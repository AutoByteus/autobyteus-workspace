# Implementation Handoff — response-blocks-681 (autobyteus-681)

## Upstream Artifact Package

Paths are relative to `<worktree>/tickets/in-progress/response-blocks-681`.

- Upstream review applicability and handoff-rule result: Medium / Low, direct implementation (no architecture review). Next: `/api_e2e_engineer`. (IR-001 returned DI-001 to `/solution_designer`; SR-002 resolved it in this ticket.)
- Requirements doc: `requirements-doc.md` (SR-002: REQ-003 extended, AC-005, DEC-005; approved by the Solution Designer within the Task's direction).
- Investigation notes: `investigation-notes.md`.
- Solution revision record: `solution-revision-record.md` (SR-001, SR-002).
- Design spec: `design-spec.md` (SR-001 `6b016798b9`; S-5 isolation rule `c7af0f9d5d`; SR-002 S-6 `f71b7ca227`).
- Supplemental task artifacts: none.
- Design review report: N/A (direct route).
- Triggering rework report: N/A (initial).

## Current Implementation Summary

- Implementation cycle: `Rework` (IR-002: S-6 for DI-001, from SR-002; IR-001 is the initial baseline).
- Implementation revision record: `implementation-revision-record.md`.
- Current implementation revision ID: `IR-002`.
- Related solution revision IDs: SR-001, SR-002.
- Related review, API/E2E and delivery revision IDs: N/A.
- Triggering finding IDs: DI-001 (resolved by SR-002 S-6).

Commits on `codex/response-blocks-681` (base `origin/personal` @ `1131b41003`; design `6b016798b9`, `c7af0f9d5d`):

| Commit | What |
| --- | --- |
| `dc8cfcd886` | S-1, S-2, S-4: the web change, its specs, the two docs and the server comment |
| `4f7b70abd7` | The rendered probe (`autobyteus-web/tests/e2e/response-blocks-probe.mjs`), the IR-001 handoff, revision record and evidence |
| (IR-002) | S-6 in `userMessageProjection.ts`, its spec, the doc sentence; the probe's direct-open desktop window; evidence IMP-009 … IMP-012 |

## Routing Classification (Mandatory)

- Task size: `Medium`. Architecture risk: `Low`. Design classification: `design-spec.md` "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`. Seven web source files, one new 16-line module, specs, two docs, one server comment; no stored or wire change.
- Classification after S-6: unchanged (one more function and its spec).
- Selected route: `Direct` (API/E2E next).
- Lightweight implementation self-review completed for the direct route: `Yes` (below).
- New design impact or escalation trigger: `None` open. DI-001 (IR-001) is resolved by SR-002 S-6. Per the guardrail on `turnId` there is no Design Impact: all three projections carry it (RB-001).

## DI-001 — The phone shows a running Team member's turn input after the turn's output (IR-001; resolved by SR-002 S-6 in IR-002)

**What the probe shows (AC-003, phone).** RB-002 opens the running worker on the phone. Its stored window starts mid-turn (`hasEarlierActiveTraceEvents`), so it does not hold the person's message that started the turn. The phone shows the loaded agent block, then **"You: CASE:TEAM Read the notes…" after it**. When the turn continues, its output opens a second block after that message.
- Screenshots:
  - `evidence/implementation/IMP-008-probe-after/RB-002-phone-1-member-opened-mid-turn.png`
  - `evidence/implementation/IMP-008-probe-after/RB-002-phone-2-turn-finished-live.png`
  - `evidence/implementation/IMP-003-probe-after-attempt-1/RB-002-phone-at-failure.png` (the whole sequence on one screen)
- Same on the base: phone opened = 1 agent block + trailing user message; phone finished = 2 agent blocks (`IMP-007-probe-before-base`).

**Cause (read, not changed).**
- The node's input state for the active turn holds that input as a `forwarded` entry (`agent-run-input-admission-state.ts`).
- On open, `applyAgentStreamSnapshot` → `handleAgentInputState` → `upsertPendingUserMessage` → `applyPendingUserMessage` cannot find the message in the stored window, so it **pushes it at the end** (`userMessageProjection.ts:139–146`).
- S-1 then sees a person's message as the last entry and correctly starts a new block.
- The block rule (S-1/S-2) is not the cause, and it is not one of the design's two causes (C-1, C-2).

**Why it is a Design Impact.** REQ-001 / AC-003 ask for one block "as the turn continues", desktop and phone, and a block ends only when the person speaks. Here the person's message is *placed* after the output it started. Fixing it means choosing where a pending or forwarded input the window does not hold belongs. That is part of the 540 input-state projection, which this design does not cover:
- drop it from the view when the window has earlier events;
- or put it before the window;
- or another option.

**Decision needed:** in this ticket (a design addition), or a follow-up with AC-003's phone Team case accepted as is?

The desktop does not show it: the live member load replaces the conversation and overlays only `pendingInput` messages the view already had. A desktop Team opened directly on a running member through the stream snapshot would take the same path. I have not probed that.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| S-1 | A block continues while the output is the same turn, also after a load | `types/conversation.ts` (`AIMessage.turnId`, never stored); `segmentHandler.ts` (`findOrCreateAIMessage(context, occurredAt, turnId)`: continue the last `ai` block when open, or when it holds the event's turn; `handleSegmentStart`, synthetic segments pass `turn_id`); `toolLifecycleHandler.ts` (both calls); `agentStatusHandler.ts` (both `handleError` calls); `runProjectionConversation.ts` (a block takes the `turnId` of its last agent-output entry) | Inter-agent, member input and notice calls unchanged: a notice, another turn, or no turn id after a finished block still starts a new block |
| S-2 | A live member load never makes a block of one tool call | `unstoredToolCallPlacement.ts` (`placeUnstoredToolCall`: `older` only when the window has earlier events and the call's Activity time is before the window's first entry); `teamMemberToolStateReconciliation.ts` (`projectedHasEarlier`; newer calls join the last `ai` block in time order, or one new block); `memberLoader.ts` (passes `hasEarlierActiveTraceEvents`) | Decisions, Activity and `enforceRecentConversationWindow` unchanged; TASK-03, TASK-04, 609 D-D2 specs unchanged and green |
| S-3 | No stored or wire change | none | RB-001: the standalone, Team member and Org member projections carry `turnId` on every agent-output entry, none on the person's message |
| S-4 | Docs | `docs/agent_teams.md` § Historical Content And Current Tool Decisions (the older/newer rule); `docs/agent_execution_architecture.md` § Run Reopen Projection Hydration (one response, one block); `run-projection-types.ts` `turnId` comment (the web reads it) | Comment only on the server |
| S-5 | Tests | below | |
| S-6 | A running turn's input is not placed after its output (DEC-005, AC-005) | `userMessageProjection.ts` `applyPendingUserMessage`: an entry not found by identity is not added when it is `forwarded`, has a node time, and that time is before the earliest row time (`liesBeforeShownWindow`, `earliestRowTime`); held, queued, found and timeless entries unchanged | Covers the stream snapshot / `AGENT_INPUT_STATE` (`upsertPendingUserMessage`) and the member load (`overlayPendingUserMessages`); doc sentence in `agent_execution_architecture.md` |

- Changes stayed within the Scope Guardrail: `Yes`.

## Lightweight Self-Review (direct route)

- **Gaps.** `turnId` is only an optional, in-memory field. With no turn id, the behavior is exactly today's (spec "an event with no turn id after a finished block starts a new block, as before", which passes on base too).
- **Placement edge.** A missing call without an Activity time, or a window without a first time, is "newer": it is never dropped from the conversation by a guess. The unit specs cover it.
- **Ordering.** Newer calls are sorted by Activity time (else by the decided evidence time) before they join the block.
- **Dead code.** The old per-call push loop is removed; nothing else became unused.

## Key Files Or Areas

- `autobyteus-web/services/agentStreaming/handlers/segmentHandler.ts`, `toolLifecycleHandler.ts`, `agentStatusHandler.ts`
- `autobyteus-web/services/runHydration/runProjectionConversation.ts`, `teamMemberToolStateReconciliation.ts`, `unstoredToolCallPlacement.ts`, `memberLoader.ts`
- `autobyteus-web/types/conversation.ts`
- `autobyteus-web/services/agentStreaming/handlers/userMessageProjection.ts` (S-6)

## Important Assumptions

- A turn id is unique within a run (the server's `turn_NNNN`), so equal ids mean the same turn of the same run.

## Known Risks

- S-6 compares node times only (row times and `accepted_at` are both the node's). A conversation with no timed row has no window: the input is appended.
- **Standalone mid-turn.** The design's W-2 premise (the loaded block is complete) did not hold in the probe. A standalone run opened mid-turn gets the stream snapshot, which replays the unconfirmed turn's frames, so the block is still open and the base already shows one block (RB-003 passes on base and change).
  - S-1 matters where a complete loaded block meets the same turn's live output: the live member load (RB-002 desktop: base 11 blocks after the release, change 1).
  - S-1 also matters for a projection-only open, which the unit specs cover.

## Environment Or Dependency Notes

- **Probe:**
  - needs `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web build:mobile-web`;
  - runs under `env -i`;
  - the server env is an explicit allowlist with the probe's own database, data root and HOME;
  - it refuses a database or data root under `~/.autobyteus` and any inherited `ENABLE_*` / `*_API_KEY` (design S-5).
  - Before the refusal guard was added (IMP-003 only), the allowlist already applied.
- **Scripted model:** an in-process LM Studio-compatible server for the native AutoByteus runtime. Its answers carry text and `read_file` calls, and one held answer keeps a turn running. No inference, no keys.
- **Pictures:** synthetic only, coloured squares with one letter.

## Checks Run

| Check | Result | Evidence |
| --- | --- | --- |
| New specs on the base sources (stash method) | Red: 9 new cases fail, the placement spec cannot import; the guard case passes (unchanged behavior) | `evidence/implementation/IMP-001-red-on-base.log` |
| The five spec files on the change | Green, 52/52 | `IMP-002-green-specs.log` |
| `pnpm -C autobyteus-web test:nuxt --run` | 834 files, 6490 passed, 2 skipped | run log (not kept) |
| `pnpm -C autobyteus-web test:electron --run` | 543/543; the first run had 1 timing failure in `PortOwnerInspectorFaults.spec.ts` (1000 ms subprocess deadline under load), 3/3 alone, full re-run green | |
| `pnpm -C autobyteus-web typecheck` | PASS (production 0; test-file errors 85, at baseline) | |
| guards, `audit:localization-literals`, `codegen:check` | Pass | |
| `pnpm -C autobyteus-server-ts typecheck` | PASS (production 0; tests at baseline 971) | |
| `pnpm -C autobyteus-server-ts test:unit` | 9376 passed; `tracked-imports` failed only while the new module was untracked, 2/2 once staged | |
| Rendered probe, base (`1131b41003` web sources, base phone bundle) | RB-001 Pass, RB-003 Pass, RB-002 Fail: desktop opened = **10 blocks, 9 of one call**; after the release 11 | `IMP-007-probe-before-base` |
| Rendered probe, change (IR-001) | RB-001 Pass, RB-003 Pass, RB-002: desktop 1 block when opened, after the release and after the reload; phone fails only by DI-001 | `IMP-008-probe-after` (also `IMP-004-probe-after`, same result) |
| S-6 spec without S-6 (IR-002) | Red: the DI-001 case and the eviction case fail; the preservation cases pass both ways | `IMP-009-s6-red.log` |
| S-6 spec with S-6 | Green, 8/8 (with the input-state handler spec, 11/11) | `IMP-010-s6-green.log` |
| `test:nuxt`, `typecheck`, guards (IR-002) | 835 files, 6498 passed, 2 skipped; typecheck PASS at baseline; guards pass | (electron and server unchanged since IR-001) |
| **Rendered probe, change with S-6** | **3/3 Pass.** RB-002: 1 block on the desktop live member load, the desktop opened directly on the running member (stream snapshot), and the phone; at open, after the release, and after the reload | `IMP-011-probe-after-s6` |
| **Rendered probe, base, with the direct window** | RB-002 Fail: desktop live load 10 blocks (9 of one call), 11 after the release; desktop direct open and phone: the turn's input after its output, 2 blocks after the release | `IMP-012-probe-before-base` |

`IMP-003-probe-after-attempt-1` is the first run. Its desktop text check had a probe bug: it read the wrong feed, then a scroll pushed the feed out of view. It is kept for its phone screenshot. Two superseded base runs with the same scroll bug were removed.

## Frontend Rendered-Result Check

- **Desktop 1440×900:**
  - `RB-002-desktop-1a-member-opened-unscrolled.png`, base vs change: base shows a "W" avatar per call (notes 31–39, appended after the window and out of order); the change shows one block in order;
  - `RB-002-desktop-2-turn-finished-live.png`;
  - `RB-002-desktop-3-reloaded.png`;
  - `RB-003-desktop-*`.
- **Desktop opened directly on the running member:** `RB-002-desktop-direct-1-opened-mid-turn.png`, `RB-002-desktop-direct-2-turn-finished-live.png` (base: "You" after the output, then a second block; change: one block).
- **Phone 390×844:** `RB-002-phone-*` (base: split; change with S-6: one block), `RB-003-phone-*` (one block).
- The final before/after pair is `IMP-012-probe-before-base` / `IMP-011-probe-after-s6`.
- **Data:** synthetic agent pictures and synthetic notes only.

## Downstream Coverage Hints / Suggested Scenarios

- **A pending approval that is not yet stored, at a live member load (W-3):** the unit specs cover it; the probe uses auto-executed tools.
- **An Org member live load:** covered at the loader level (`agentOrgContextHydration.spec.ts`) and RB-001's turn ids. A rendered Org case is not in the probe.
- **S-6 at a live window eviction:** a long live turn whose window evicts the input, then an input-state repeat (unit spec; not rendered).

## API / E2E / Executable Coverage Still Required

- API/E2E validation of AC-001 … AC-005. The probe can be re-run: `node autobyteus-web/tests/e2e/response-blocks-probe.mjs --output-dir <fresh dir>`.
