# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-002 (DI-001 from implementation: a running turn's input placed after its output; included, still within the Task's direction).
- Requested by: `/project_task_manager` (Task autobyteus-681, from the founder's report and two screenshots, 2026-11-30).
- Approved by: the Solution Designer within the Task's direction. The Task fixes the outcome: one response is one block, live and read back, on desktop and phone, in agent, Team and Org runs. No product decision is open. The user is informed through the PM.
- Evidence: `investigation-notes.md`. The cause was reproduced with real Claude Agent SDK frames on an isolated node, replayed through the production web code.

## Scope Guardrail

- **In scope:** where the conversation view starts a new agent block when a run's stored state is loaded into a view that is also live. The view is the event monitor, on desktop and phone, in agent, Team and Org runs. The two causes:
  - **C-1:** a member load in a live Team or Org adds one block per stray tool call;
  - **C-2:** a load in the middle of a turn starts a second block for the rest of that turn.
  - **C-3** (SR-002, DI-001): on a load whose shown window starts mid-turn, the node's input state re-adds the turn's own `forwarded` input **after** the output it started, so the turn continues in a second block.
- **Out of scope:**
  - the server's stored window and the Activity window (their sizes and what they count);
  - the earlier-pages browse view (it already groups by turn; its missing notices are autobyteus-685's item from 677 FU-001);
  - how notices split blocks (unchanged);
  - any release.
- **Preserved:**
  - **Tool decisions in a live Team or Org member load** (autobyteus-team fix `1f407b3bf2`, `docs/agent_teams.md` § Historical Content And Current Tool Decisions). A pending approval is not erased, an approved or executing call is not regressed, terminal outcomes stay, and conflicting evidence fails the candidate. An observed live call that is not yet stored stays visible with its controls.
  - The Activity panel's contents.
  - Stored data, unchanged (no migration).
  - 674's and 677's rows: the person's picture, "You", the "New task" notice, the peer owner.

## Requirements

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | One agent's consecutive output (text, thinking, tool calls) renders as **one block with one avatar and name** until the person speaks, another agent's message arrives, or a notice starts a new turn. The same holds live, after a reload, after a run or member is opened while it works, and after a member load in a live Team or Org. It holds on desktop and phone, in agent, Team and Org runs | Task |
| REQ-002 | Loading stored state into a live view **never creates a block for a single tool call**. A live tool call that the stored window does not contain because it is **older** than the window stays out of the conversation; it remains in the Activity panel. A live call that is **newer** than what was stored (not yet written) joins the latest agent block | Task; cause C-1 |
| REQ-003 | A load during a turn keeps the rest of that turn **in the same block** as the part that was loaded, and never shows the person's message that started the turn **after** that turn's output | Task; causes C-2, C-3 (SR-002) |
| REQ-004 | The preserved guarantees above hold, in particular the tool-decision rules of a live member load | Task ("keep … intact") |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 002, 004 | A live member load whose stored window holds 90 tool calls and 10 texts, while the live state holds the last 100 tool calls: the conversation has **no** single-tool block. The 10 older calls are not in the conversation and are in Activity. A live call with a pending approval that is not yet stored is in the latest block, still pending, with its controls. A newer completed call that is not yet stored is in the latest block. The existing reconciliation specs (TASK-03, TASK-04, autobyteus-609 D-D2) pass unchanged in meaning | Unit specs (reconciliation and member loader), Team and Org |
| AC-002 | 003 | A stored conversation whose last agent output is turn T, then live output of turn T: one block. Live output of a later turn U after a notice: a new block, as today. Output whose event carries no turn id follows today's rule | Unit specs (segment, tool and hydration) |
| AC-003 | 001 | On a real built node with a scripted runtime and a synthetic agent picture: a Team member with more than 100 events and text between tool batches (the founder's pattern) is opened while the Team runs, then reloaded. A standalone run is opened mid-turn. Each response is one block with one avatar: after the member load, after the reload, and as the turn continues. Desktop 1440×900 and phone 390×844 rendered screenshots, before (on the base) and after. An Org member load is covered at least at the loader level | Built-server E2E or probe; screenshots |
| AC-004 | 004 | The whole web suite and its gates pass. 677's notice rows and 674's picture rows render as before | Suites |
| AC-005 | 003 | A shown window that starts mid-turn, while the input state still lists the turn's input as `forwarded`: the input is not added after the output, the shown block is one, and the continuing turn joins it. Held or queued inputs still show at the end, and a `forwarded` input newer than the shown window (not yet stored) still shows. The same holds when a long live turn's window has evicted the input and the input state is sent again. The probe's RB-002 on the phone and a desktop Team opened directly on the running member each show one block | Unit specs (`userMessageProjection`); probe RB-002, desktop and phone |

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Fix the merge or align the three windows? | Aligning the server's 100 events with the web's 100 tool activities would not remove the defect: the live state can still be ahead of storage, because memory is written through a queue alongside the stream. The Activity window is per tool by design. **Fix the one place that creates blocks while merging**, and give it a clear rule for "older than the window" versus "not yet stored". The windows stay | Solution Designer | Decided |
| DEC-002 | How a live tool call missing from the stored conversation is classified | A call is **older** when the stored window does not start at the run's beginning (`hasEarlierActiveTraceEvents`) and the call's own node time is before the stored window's first entry. Times are node times on both sides (autobyteus-628). Otherwise it is **newer**. "Terminal means older" was rejected: a completed call can be not yet stored | Solution Designer | Decided |
| DEC-003 | Where newer calls go | Into the last agent block when the conversation ends with one; otherwise into **one** new agent block holding all of them in time order. Never one block per call | Solution Designer | Decided |
| DEC-004 | How a mid-turn load stays one block | By turn identity, which already exists. The stored projection already sends each agent-output entry's `turnId`; the web ignores it today. A loaded agent block keeps the turn id of its latest output, and so does a live block. Live output of the **same turn** joins that block even though a loaded block is complete. A different turn, or an event with no turn id, follows today's rule. No wire change | Solution Designer | Decided |
| DEC-005 | Where a `forwarded` input the shown conversation does not hold belongs (C-3, DI-001) | A `forwarded` input has already started its turn. If its node time (`accepted_at`) is **before the earliest row the conversation shows**, it belongs before the shown window, so it is **not shown** (the stored history keeps it; a reload or the earlier pages show it in place). Otherwise, when it is newer and not yet stored, it is appended as today. Held and queued inputs are unchanged: always shown at the end, since they start the next turn. This is the same time rule as DEC-002, applied to inputs. "Insert before the window" was rejected: it would show one stray row above a window that starts mid-turn | Solution Designer | Decided |
