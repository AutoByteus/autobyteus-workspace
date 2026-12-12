# Handoff — autobyteus-789 to architecture review, round 4

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- Answers: ARCH-REV-003 (Fail, AR-009, Medium).
- Classification: **Architecture Design Complete (revised)**, SR-009; task_size `Large`, architectural_risk `High`. Your Pass counts as the founder's design approval (his standing rule).

## Where the package is

Nothing has moved since round 3.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar`, branch `codex/autobyteus-789-lead-radar-chat-order-phone` (at `4e64142ecb`). The ticket-doc edits SR-006..SR-009 are uncommitted in the ticket folder.
- Lead Radar clone: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-app`.

## Documents attached

- `design-spec.md` (SR-009). Its section "Review Response (ARCH-REV-003)" indexes the changes.
- `requirements-doc.md`: DEC-017 is now the founder's own decision.
- `solution-revision-record.md` (SR-009).

## What changed (AR-009, option (b))

1. **Evidence row corrected.** Each runtime ends a failed turn differently:
   - native: `TURN_FAILED`, then `TURN_COMPLETED`;
   - Codex: one turn-terminal `ERROR` and no `TURN_COMPLETED` (`codex-turn-event-converter.ts:72-80`, `agent-turn-lifecycle-state.ts:254-263`);
   - a runtime-global `ERROR`: retires the active turn (`:246-251`).
2. **Contract A, "Turn ends".** Every turn an app sees start ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR`, on every runtime. The app's `ERROR` means "the turn failed and has ended". The stream subscription keeps this exact for each subscription:
   - after sending `ERROR` for turn T, it drops the next `TURN_COMPLETED` / `TURN_INTERRUPTED` whose turn ID is T or absent, until the next `TURN_STARTED`;
   - it drops a re-emitted `TURN_FAILED` of a turn it already reported (it remembers the last 32 IDs).

   Codex and runtime-global failures need no rule. This also matches how Socratic already handles `ERROR` (`settleLiveTerminal`).
3. **DS-F4 panel.** `ERROR` returns "turn ended" and settles; the history's `TURN_FAILURE` entry replaces the live line. File-mapping row added: `agent-chat-model.ts`.
4. **Lead Radar monitor.** Each of the three turn ends maps to `turnEnded {interrupted, errorMessage}`. No pairing state is kept, and the off-spine "Turn-error pairing" row is replaced by "One end per turn" (the subscription).
5. **Rule table.**
   - RUN_FAILED runs `shutDownIfIdle` after its writes and unwatches only when `shutDown: true`. When the answer is `false`, the turn still running will send its end, and that end retries.
   - Worker start terminates both ATTACHED and FAILED bindings.
   - No failed run stays live waiting for a message (U-003).
6. **Walk.** Rows added for a Codex failed turn, a runtime-global failure and a native failed turn. The guide row now names the three turn ends.
7. **API/E2E.** Add a Codex failed-turn case: one `ERROR`, no other end; the panel settles; Lead Radar ends the run, and a first search shows `run_failed`.

## DEC-017 (instructions of a reopened run)

The founder asked about this. At first he said old searches should simply stay history. After the fix was explained, he chose the latest instructions: "if it is really doable I would go for it". So the SR-008 design is unchanged: the native restore replaces the leading system message with the current prompt. For a short time I had edited the docs to "leave it", then restored them. The content is the SR-008 design. Two things moved: the `WorkingContextSnapshotBootstrapper` ownership entry now sits just before `TeamAgentEvent`, and its two file-mapping rows sit just after the `team-agent-event.ts` row. I added one sentence to Risks: "one replacement at restore, no wider refactor". DEC-017 now records option (c) and the founder's choice.

## After your Pass

The implementation round carries:
- AR-009;
- CR-005 and CR-006;
- the Local Fixes CR-003 and CR-004.

Then code review, and API/E2E with: AC-011 on native and live Codex; native and Codex failed turns; the first-turn race probe.

Open founder items:
- the Tavily test key (DEC-009, needed for Lead Radar's release);
- beta or stable for the AutoByteus release (Delivery asks at verification).

FU-005 must be fixed before the 1.2.0 release.
