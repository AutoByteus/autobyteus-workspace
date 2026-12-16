# Requirements Document — Model Router feedback (autobyteus-314)

## Document Status

- Status: `Blocked` — **Waiting For Prerequisite** (cross-runtime resume, PRE-001), decided by the user 2026-10-27
- Current solution revision ID: `SR-001`
- Package identifier: `model-router-outcome-feedback`
- Request / ticket: Project Task **autobyteus-314** "Model Router feedback: the router learns how its choices went, and the page shows the router as limited when it is" (FU-001, FU-011 of autobyteus-32; FU-004 of autobyteus-313)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-10-27
- Approval: not yet; three decisions were put to the user (below) and are on hold with the Task.

## Prerequisites

| ID | Prerequisite | Why this ticket cannot reach its goal without it | Evidence | Status |
| --- | --- | --- | --- | --- |
| PRE-001 | **Cross-runtime resume**: continue an agent's in-progress work on a different runtime/model (e.g. after its runtime hit a usage limit mid-run), seeded from the agent's work journal, although each runtime keeps its conversation in its own internal format | The user, 2026-10-27: "when one agent is running … suddenly the runtime … hit the limit … then we need to resume a certain agent with a different runtime … the resume will be very different, because the internal language for a runtime is different from other runtime … this model router feedback maybe is dependent on that one … we have to stall here." The value of outcome feedback is acting on a failure (moving the work to another runtime), not only telling the router. | User decision; investigation C-01…C-06 | Requested from `/project_task_manager` 2026-10-27 |

## Open decisions on hold (to resume after PRE-001)

| ID | Question | Recommendation (Solution Designer) | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Classify failures as usage limit / sign-in / model unavailable? (Challenged: reliable only on Codex and Claude, C-02, C-03; text-only on Grok/Antigravity, C-04, C-05; the provider-error contract forbids app classification, C-01) | Pass every terminal failure of a router-chosen run with the runtime's own message and any structured code; the router judges | User | On hold |
| DEC-002 | When the router hears about a failure | In its next routing request ("since your last request …") | User | On hold |
| DEC-003 | Page: router status and Decisions | Problem line "The Model Router's last turn failed: <provider message>"; Decisions marks failed runs (existing amber note style) | User | On hold |

## Not blocked by PRE-001 (offered to the user as a separate small piece)

- FU-004 of autobyteus-313: when the router's launch changes, stop the replaced router run's runtime session (it stays in history).
- FU-011: the router's honest status when its own model fails (DEC-003, first half).
