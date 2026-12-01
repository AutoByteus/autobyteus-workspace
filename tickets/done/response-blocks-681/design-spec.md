# Design Spec

## Basis

- Requirements: `requirements-doc.md`, SR-002, `Approved` (REQ-001…004, AC-001…005, DEC-001…005). SR-002 adds S-6 for DI-001.
- Evidence: `investigation-notes.md` and `evidence/investigation/`, the real-frame captures and their replays through production code. The base is `origin/personal` @ `1131b41003`.
- DESIGN.md rules applied:
  - fix the existing owner (best practice 3);
  - no new state beyond one in-memory field;
  - no stored or wire change (rule 13 does not apply: a bug fix that leaves the data unchanged);
  - no compatibility branch (rule 9).

## Data Contract

- **Stored data:** unchanged. No migration.
- **Wire:** unchanged. Each run projection's `conversation` entries already carry `turnId` on an agent's own output entries. The server fills it in `run-history/projection` (autobyteus-461 SR-087), and it was confirmed in the capture of a Team member projection. **The web starts reading it.**
  - The web type `RunProjectionConversationEntry` (`services/runHydration/runProjectionConversation.ts`) gains `turnId?: string | null`.
  - The server's doc comment on `turnId` (`run-projection-types.ts:51–55`, "The web ignores it") is corrected to say what reads it.
- **In memory (web only):** `AIMessage.turnId?: string` (`types/conversation.ts`) holds the turn of the latest output this block holds. It is set by:
  - the live handlers, when a block is created or joined by an event that has a turn id;
  - `buildConversationFromProjection`, from the last agent-output entry the block holds.

  It is read only by `findOrCreateAIMessage`. Nothing stores it.

## Task Size And Architectural Risk

- `task_size`: **Medium** (unchanged by SR-002: one more function and its specs). The change is web-only: about seven source files, their specs, and two documents (S-1…S-5), plus a built-server E2E or probe with rendered screenshots.
- `architectural_risk`: **Low**.
  - It is a bounded change inside the existing owners: block creation in `findOrCreateAIMessage`, the hydration builder, and the reconciliation's placement of calls.
  - It changes no tool decision, no store, no wire and no stored data.
  - The guarded behavior (live tool decisions) keeps its rules and its specs.
- Route: **direct to implementation** (`get_handoff_rules`: Small/Medium and Low).

## Design

### S-1. One block per turn, also across a load (C-2, REQ-003, DEC-004)

- **`findOrCreateAIMessage(context, occurredAt, turnId?)`** in `services/agentStreaming/handlers/segmentHandler.ts` returns the last message when:
  - it is an agent message and **either** not complete (today's rule) **or** `turnId` is given and equals the message's `turnId`.

  Otherwise it creates a block, as today. When `turnId` is given, the returned block's `turnId` is set to it.
  - **It does not reopen a complete block** (`isComplete` stays). Events without a turn id therefore never join a finished block. This keeps the notice rule: a provider-started turn opens with its notice in a new block, as live today.
- **Callers pass the event's turn id where the event has one:**
  - `segmentHandler` (`SEGMENT_START`, `payload.turn_id`);
  - `toolLifecycleHandler` (both creation points, `turnId`);
  - `agentStatusHandler` and `teamHandler` only if their payloads carry a turn id.

  Do not invent one. `memberInputMessageHandler` and `systemTaskNotificationHandler` stay without one.
- **`buildConversationFromProjection`** sets each agent block's `turnId` to the `turnId` of the **last** agent-output entry it holds, when that entry has one.
  - The block still spans everything between input entries, as today; only its latest turn matters for continuation.

### S-2. A live member load places stray calls correctly (C-1, REQ-002, DEC-002, DEC-003)

**`reconcileTeamMemberToolState`** (`services/runHydration/teamMemberToolStateReconciliation.ts`):

- **New input:** `projectedHasEarlier: boolean`, the projection's `hasEarlierActiveTraceEvents`. `memberLoader.ts:129` passes `projection.hasEarlierActiveTraceEvents === true`.
- **Decisions are unchanged.** `collect`, `decide`, the conflict errors, and the Activity list (every decided call stays in `activities`) are as today.
- **Only the conversation placement of a decided call that the stored conversation does not contain** (today: lines 137–140, one new block per call) changes:
  1. **Older:** `projectedHasEarlier` is true, and the call's own time is **before** the earliest timestamp in the projected conversation.
     - The call's own time is the time of its Activity evidence; a call with no Activity evidence counts as newer.
     - An older call is **not placed in the conversation.** It stays in Activity.
  2. **Newer:** everything else. All newer calls, in their own time order, are appended to the **last agent block** when the conversation ends with one; otherwise they go into **one** new agent block (its timestamp is the earliest of theirs).
- `enforceRecentConversationWindow(conversation)` still runs last, as today.

### S-6. A running turn's input is not placed after its output (C-3, SR-002, DEC-005)

- **Owner:** `applyPendingUserMessage` in `services/agentStreaming/handlers/userMessageProjection.ts`. This is the one place an input-state entry enters the conversation, through `upsertPendingUserMessage` (stream snapshot and `AGENT_INPUT_STATE`) and `overlayPendingUserMessages` (member load).
- **Rule:** when the entry is not found by identity, it is appended as today, **except** when all of these hold. In that case it is **not added**:
  - its `pendingInput.state` is `forwarded`;
  - it has a node time;
  - that time is before the earliest timestamp of any row the conversation holds.
- Held and queued entries, found entries (updated in place, as today) and entries with no time are unchanged.
- **Why the time rule needs no `hasEarlierActiveTraceEvents` flag:** memory is written in order. If any later row of the run is stored, the input that started it is stored too. So a missing `forwarded` input older than every shown row lies outside the shown window, whether a load or the live window's eviction caused that.
- **Specs** (`userMessageProjection` or its handler spec):
  - the DI-001 case: a mid-turn window plus a `forwarded` older input gives no user row, and the next live output of the turn joins the block;
  - a `forwarded` input newer than the window is appended;
  - a held or queued input is appended;
  - a found input is updated in place;
  - live eviction followed by a repeated input state does not re-add it.
- **Probe:** RB-002 on the phone, plus a desktop Team opened directly on the running member (the stream-snapshot path). Each shows one block, before and after.

### S-3. Org and standalone

- The Org member path uses the same `memberLoader` with its own `liveToolAuthority` (`agentOrgContextsStore.ts:172`), so S-2 covers it.
- Standalone opens (`runStoredStateLoader.ts`) and first Team or Org hydration (`teamRunContextHydrationService.ts`, `agentOrgContextHydration.ts`) do not reconcile. They get S-1 through `buildConversationFromProjection`.

### S-4. Documents

- `autobyteus-web/docs/agent_teams.md` § Historical Content And Current Tool Decisions: replace "Missing historical tool entries can retain one observed live invocation" with the rule:
  - an older call stays in Activity only;
  - a not-yet-stored call joins the latest agent block;
  - never a block per call.
- The web's conversation or streaming doc that describes block creation (find it; e.g. `autobyteus-web/docs/` on agent streaming) states the one rule: a block continues while the output is the same turn, also after a load. If no doc owns it, add the rule to the streaming doc.

### S-5. Tests (TESTING.md)

- **Unit, reconciliation** (`teamMemberToolStateReconciliation.spec.ts`): AC-001's case, using the counts from run 6.
  - The existing TASK-03, TASK-04 and 609 cases stay.
  - Add: a pending-approval call that is not yet stored lands in the latest block, still pending; a newer completed call lands there too; an older call is in Activity only; nothing creates a one-call block.
- **Unit, member loader:** `hasEarlierActiveTraceEvents` reaches the reconciliation, for a Team and an Org target.
- **Unit, S-1:**
  - `segmentHandler` and `toolLifecycleHandler` specs: a complete loaded block of turn T plus live T output gives one block;
  - turn U, or a notice, gives a new block;
  - an event with no turn id gives today's behavior;
  - a `runProjectionConversation` spec covers the block's `turnId`.
- **Built-server E2E or probe (AC-003)**, with a scripted runtime and synthetic pictures:
  - the founder's pattern: more than 100 events with text between tool batches, a member load in a live Team, then a reload;
  - a standalone run opened mid-turn;
  - rendered desktop and phone screenshots, before on the base and after.
- The investigation's replay file stays **uncommitted** (it reads `/tmp`). Its method and results are in the ticket.
- **Server isolation for every built-server step (PM's warning from autobyteus-675, until autobyteus-623 fixes TESTING.md).**
  - Start every server of an E2E, live or probe run under `env -i` with an explicit allowlist.
  - Never inherit `DATABASE_URL`, `ENABLE_*` or `*_API_KEY`. Unsetting the `AUTOBYTEUS_*` roots alone is not enough.
  - Refuse to start a server whose database or data root is under `~/.autobyteus`.
  - Why: in 675, an inherited `DATABASE_URL` let `prisma migrate deploy` reach the founder's live `production.db`.
  - The investigation's `capture.mjs` already builds its environment from an allowlist with a temporary database and data root. Its `HOME` is the real one only for the signed-in Claude CLI.

### Walks

- **W-1, the founder's case.** A live Team, an API/E2E-like member whose stored window has 90 calls and 10 texts, while the live Activity has the last 100 calls. On opening the member, the 10 older calls are classified older (before the window's first entry) and stay in Activity. The conversation is the stored window, with the turn's block as one. Its turn id is T, so the next live call of T joins it: one avatar.
- **W-2, standalone opened mid-turn.** The stored block ends with turn T. Live `SEGMENT_START` for T joins it. `TURN_COMPLETED` closes it. A notice, then turn U, opens a new block, as today.
- **W-3, a pending approval not yet stored.** At a member load, a live call `awaiting_approval` has Activity evidence after the window's first entry, so it is newer. It is appended to the last agent block, pending with its controls. Approving it goes through the normal command path.
- **W-4, a whole run inside the window** (`hasEarlier` false). No call is older; missing calls are not-yet-stored calls and join the latest block.

## Change Scope

- **Changed:**
  - `autobyteus-web`: `types/conversation.ts`; `services/agentStreaming/handlers/segmentHandler.ts`, `toolLifecycleHandler.ts`, `userMessageProjection.ts` (S-6) (and `agentStatusHandler.ts` or `teamHandler.ts` only if their payloads have a turn id); `services/runHydration/runProjectionConversation.ts`, `teamMemberToolStateReconciliation.ts`, `memberLoader.ts`;
  - their specs; `docs/agent_teams.md` and the streaming doc;
  - `autobyteus-server-ts/src/run-history/projection/run-projection-types.ts`, a comment only.
- **Not changed:**
  - the server's windows, the Activity window, the browse view, the notice split;
  - stored data, the GraphQL schema, the phone shell (it renders the same `AgentEventMonitor`).
- **Follow-ups if met:** none expected. Record any in `follow-ups.md` (shared/ticket-scope.md).

## Guidance

- Keep S-2's classification a small pure function with its own spec. Do not add a store or a cache.
- If an event that opens a block has a turn id that the design does not list, pass it. If one has none, do not derive one from other state.
- Before the E2E, confirm that the standalone and Org projections carry `turnId` on agent output (as the Team projection does). If one does not, stop and report a Design Impact rather than adding a fallback.
