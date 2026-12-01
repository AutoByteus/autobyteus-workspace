# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-002 | Implementation IR-001, DI-001 (2026-12-01) | SR-001 | Requirements `Approved` (REQ-003 extended, AC-005, DEC-005). Design S-6 added. Still Medium / Low, direct | `requirements-doc.md`, `design-spec.md` |
| SR-001 | Task autobyteus-681 from `/project_task_manager`, 2026-11-30. Paused for 677 and resumed 2026-12-01 | N/A | Requirements `Approved` (Solution Designer, within the direction). Design complete: Medium / Low, direct implementation | `investigation-notes.md`, `requirements-doc.md`, `design-spec.md`, `evidence/investigation/` |

## Revision Entries

### SR-001 — Cause found by reproduction; one rule for block boundaries across a load

- **Trigger:** the founder's report. The API/E2E engineer's run showed every tool call as its own row with the agent's picture, while another engineer's showed one block.
- **Investigation:**
  - Real Claude Agent SDK frames were captured on an isolated node and replayed through the production web code: live, reloaded, browse, mid-turn load, and member load in a live Team.
  - The live, reloaded and browse paths already group one block per turn.
  - **C-1, the founder's picture:** a member load in a live Team or Org appends every live tool call missing from the stored window as its own block. Missing calls come from three window rules counted three ways, and from the memory write queue. Reproduced as 10 stray one-call blocks for 10 texts in the stored window (run 6).
  - **C-2:** a load mid-turn starts a second block for the rest of the turn.
- **Requirements:** REQ-001…004, AC-001…004, DEC-001…004. All are within the Task's direction, so the Solution Designer approved them. The user is informed through the PM. No product decision is open.
- **Design:** S-1…S-5.
  - Turn identity continues a block across a load. It uses the `turnId` the projection already sends, with no wire change.
  - The reconciliation places a missing call by time: older calls go to Activity only; newer calls go into the latest block, never one block per call.
  - Tool decisions are unchanged.
- **Classification:** `task_size` Medium, `architectural_risk` Low. Direct route to `/implementation_engineer`.
- **Design principles checked:**
  - 1: the real path was traced and reproduced, not read;
  - 11: the "missing from the stored window" fact gets one owner and one rule;
  - DESIGN.md rule 9: no compatibility branch;
  - rule 13: no data change.
- **Design cases:** none added. No review found a design mistake. The defect predates this ticket.

### SR-002 — DI-001: a running turn's input is placed after its output (included)

- **Trigger:** implementation IR-001, Design Impact DI-001 (`implementation-handoff.md`). The probe's RB-002 opened a running Team worker on the phone and showed:
  1. the loaded block;
  2. "You: …", the input that started the turn;
  3. a second block for the continuing turn.

  The base shows the same.
- **Cause:** `applyPendingUserMessage` appends an input-state entry the window does not hold, including a `forwarded` input that is older than every shown row.
- **Decision:** in this ticket. It is a load placing a row after the output, which splits a turn, so it falls within the Scope Guardrail ("where the view starts a new agent block when stored state is loaded into a live view").
  - REQ-003 is extended and AC-005 and DEC-005 are added. This stays within the Task's direction, so the Solution Designer approved it and the user is informed through the PM.
  - The rule is the same time rule as DEC-002, applied to inputs. The design adds S-6.
- **Classification:** unchanged, Medium / Low, direct.
