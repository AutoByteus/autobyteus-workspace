# Handoff Summary — compaction-card-placement-60 (autobyteus-60)

The compaction card sits where the compaction happened again: what the agent did before it stays above, the rest of the turn follows below, for one or several compactions in a turn, while watched live, after a reload during the turn and after a reconnect.

- `task_size=Small`, `architectural_risk=High`, reviewed route (architecture review, source review, test-code review).
- Worktree / branch: `/home/autobyteus/workspace/autobyteus-60`, `autobyteus-60-compaction-card-placement` (no push remote).
- Product code `f089860e40` (four files under `autobyteus-web`); tests `ce3a8c3963`, `15380a6342`, `94225c3bb0`.
- Integrated state: merge `89a7a07962` of `origin/personal` `e649c44e69` (autobyteus-55; no conflict, no file in common). The base had not moved at delivery start.
- Reviews: ARCH-REV-002 Pass; CRR-001 Pass (no findings); CRR-003 Pass (TR-001 resolved).
- API/E2E: `Pass` (`API-REV-002`), 95% final confidence.
- Delivery verification: from the evidence (`release-deployment-report.md` § Verification). No user check needed.
- Accepted unverified risks with `DEC-*` IDs: none.
- Release: none (the release guide's default; the Task asks for none). A beta is available on request; the next one would be `v1.5.15-beta.13`.

## What changed

- A provider compaction now marks the agent block it ends, and such a block is never continued (it was continued since autobyteus-681, `v1.5.15-beta.6`).
- A reconnect's snapshot starts with no compaction state, so it places the cards as a first open does.
- No server, wire, stored-data or card-look change.
- `agentRunStreamReconnection.ts` and its spec are untouched (the other ticket's work, no collision).
- Tests: a durable compaction suite in `test-support/conversation-order/`, a scripted Claude CLI, phone case `MSP-60-1`, and a baseline fix of the Stop recorder.

## What the user sees after a reload (bounded, not changed here)

After a compacted turn has **finished**, reopening or reconnecting shows the last successful compaction's card and what followed it; the earlier output and cards are not shown, although a view that watched live showed them. This is the node's documented archive behavior, older than this ticket and out of its scope: `FU-003`, a product decision.

## Not tested

- A compaction by a real model (the runtime was scripted with recorded frame shapes; `TESTING.md` runs a live compaction only on the user's request).
- Grok, DeepSeek Harness and Antigravity processes (their own payload builders were used).
- The Electron window (renderer-only change).
- ASM-001: a card at exactly the same millisecond as the next block is drawn after it; not reached on a real node (5 to 7 ms apart with everything in one write).

## Open points for the Solution Designer

- Follow-ups not sent yet: `FU-001`..`FU-004`, `FU-006` (new, delivery; not urgent). `FU-005` (urgent) was sent.
- The Task asks for the merge commit and the first beta that carries the fix: the merge commit is in the terminal message; no beta carries it yet.
