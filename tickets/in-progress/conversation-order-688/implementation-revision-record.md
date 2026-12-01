# Implementation Revision Record — autobyteus-688

The current code and [implementation-handoff.md](implementation-handoff.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, [handoff-part-a.md](handoff-part-a.md), Part A (direct) | N/A | `Initial Baseline` | SR-002, SR-004, SR-005, SR-011 | Part A implemented: A-1 harness and MSP-688-1, A-2, A-3, F-1 (REQ-A5); F-2..F-4 recorded as `it.fails` |
| IR-002 | Solution Designer, [handoff-part-b.md](handoff-part-b.md), Part B Step 1 | N/A (decisions DEC-011, DEC-012, DEC-013 from Step 1's gates) | `Part B step` | SR-012…SR-016, ARCH-REV-003 | Step 1: history frames, the input row step, the recorder from the row, DEC-011/012/013, the writer gate and the order gate |
| IR-003 | Solution Designer, Part B Step 2 (continue to steps 2-4) | N/A | `Part B step` | SR-016, ARCH-REV-003 | Step 2: the frames snapshot, the pure fold and applyLiveAgentFrame, every run opens from its stream; F-4 fixed |
| IR-004 | Solution Designer, Part B Step 3 (continue to steps 2-4) | N/A | `Part B step` | SR-016, ARCH-REV-003 | Step 3 (3a, 3b, 3c): members on their own streams; root streams number only what their views show; C-8 `lastActivityAt` |

## Revision Entries

### IR-004 — Part B, Step 3: members on their own streams, root views without their conversations, the node's last activity

- Triggering role and round: Solution Designer, "go straight on to Steps 2, 3 and 4"; Step 3 of four in three commits (3a `7d562acff6`, 3b `4deb95fa7e`, 3c), on `codex/conversation-order-688`, not pushed.
- Triggering finding IDs: N/A. No difference the design leaves open was found; the mechanism choices are in the handoff's "Decided inside the design".
- Classification: `Part B step`. Prior result: IR-003 (`43164556c7`). Current: the Step 3c commit.
- Behavior affected: C-6 (member identity, status and stored reads, command refusal, root streams' frame table), C-8, UC-3 (a member's view), the web's fold (live-only effects: no run-list time from frames).
- Implementation delta and files: the handoff's Part B Step 3 section.
- Local validation: IMP-14, IMP-15, IMP-16, IMP-17.
- Remaining limitations: FU-003 (a live AGY e2e already broken before this ticket); the rendered check waits for step 4.

### IR-001 — Part A: the conversation-order invariant, the run list's clock, the doc, one inter-agent origin

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/conversation-order-688/handoff-part-a.md`, Part A (Medium / Low, direct implementation); paused and resumed by the founder (SR-011).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: `3e48a5379d` (A-3), `d3de59a341` (A-2), `6890c65051` (F-1), `d43e78a523` (A-1 harness), `2486e69e5a` (TESTING.md), `ede51d31d4` (MSP-688-1), plus the handoff commit.
- Related solution revision IDs: SR-002 (Part A), SR-004 (REQ-A5, DEC-008), SR-005 (F-4), SR-011 (A then B); decisions DEC-005, DEC-007, DEC-008, DEC-010.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial Part A handoff.
- Approved behavior or requirement IDs affected: REQ-A1, REQ-A2, REQ-A3, REQ-A4 (the regression spec carried), REQ-A5.
- Implementation delta: the handoff's Reviewed Behavior Implementation Trace.
- Changed files or areas: `test-support/conversation-order/`; `autobyteus-web/services/agentStreaming/{agentStreamMutationEffects,agentStreamMessageProjector}.ts` and the projector spec; `autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders.ts`, the router test, `message-sender-recording.test.ts`; `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs`, `mobile-shell-probe.mjs`; `autobyteus-web/docs/agent_execution_architecture.md`; `TESTING.md`; root `package.json`.
- Local validation and result: IMP-01…IMP-06 (the handoff's Checks Run).
- Next recipient or routing: `get_handoff_rules` for Part A (Medium / Low).
- Remaining limitations or risks: F-2, F-3 and F-4 stay until Part B steps 1–4; the phone does not prove the eleven-call turn or the switch (DEC-010).

### IR-002 — Part B, Step 1: history frames, the input row step, the recorder from the row, the gates

- Triggering role, report path, and round: Solution Designer, `handoff-part-b.md` (Large / High, ARCH-REV-003 Pass); Step 1 of four, on `codex/conversation-order-688`, not pushed (beta.7 hold).
- Triggering finding IDs: N/A. Step 1's gates raised three differences, each decided before going on: Claude's tool card kind (DEC-011, SR-014), the delivery event's false premise (DEC-012, SR-015), the peer-node envelope (DEC-013, SR-016).
- Classification: `Part B step`.
- Prior authoritative result: IR-001 (Part A, merged into `personal`).
- Current authoritative result: the Step 1 commit on the branch.
- Related solution revision IDs: SR-012, SR-013, SR-014, SR-015, SR-016. Architecture review: ARCH-REV-003 (N-1 applied: the native INTER_AGENT_MESSAGE conversion removed; N-2: the Org/collaboration case in the gate).
- Related code-review, API/E2E and delivery revision IDs: N/A.
- Why recorded: Step 1 of Part B is complete with its gates.
- Behavior affected: C-2, C-3 (kinds, publish point, once, lists), the recorder, DEC-011, DEC-012, DEC-013, V-4.
- Implementation delta: the handoff's Part B Step 1 trace.
- Changed files or areas: the handoff's Part B Step 1 Key Files.
- Local validation and result: IMP-07…IMP-11.
- Next recipient or routing: Step 2 on the same branch; the Part B handoff goes by `get_handoff_rules` (Large / High) after step 4.
- Remaining limitations or risks: F-4 until step 2, F-2 until step 3, F-3 until step 4; DeepSeek history not gated; FU-001.

### IR-003 — Part B, Step 2: the frames snapshot, the pure fold, opens from the stream

- Triggering role and round: Solution Designer, "go straight on to Steps 2, 3 and 4"; Step 2 of four, on `codex/conversation-order-688`, not pushed.
- Triggering finding IDs: N/A. No difference the design leaves open was found.
- Classification: `Part B step`. Prior result: IR-002 (`f35b649a9a`). Current: the Step 2 commit.
- Behavior affected: C-1, the web's fold (AR-002, AR-007), UC-1, UC-2; F-4 (A-1 H-mixed E3) now passes.
- Implementation delta and files: the handoff's Part B Step 2 section.
- Local validation: IMP-12, IMP-13.
- Remaining limitations: the pending tray stays placed by time (no step assigned); `GetRunProjection` (web) goes at step 4; members keep their builders until step 3.
