# Handoff: architecture review of SR-008…SR-016

- Ticket: autobyteus-729, "Team members: stopping one member must not stop the others; and changing the team's settings applies to every member". Task `autobyteus-729` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, delegated by `/project_task_manager` for the founder.
- From: Solution Designer. To: `/architecture_reviewer`. Date: 2026-12-21.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop`, base `origin/personal` 37759a4616 (rebased 2026-12-21; nothing pushed). Ticket folder: `tickets/in-progress/team-member-stop-729/`.
- Classification: `Architecture Design Complete`, `Large` / `High`.
- The founder's go for this review (2026-12-21, in my conversation): "if you finished your own work, then send for review".

## What to review

Your last decision was ARCH-REV-003, Pass (9.95) at SR-007, with AR-008 (Low). Since then the design changed in substance. `design-spec.md`, section "Changed since the reviewed design (SR-007)", lists it. In short:

1. **The founder's rule, "stop it to change it" (SR-010…SR-014).** A Save from Settings changes only what is stopped: a member needs that member stopped; the Team's own choice needs the Team stopped. Settings never stops anything (`mayStop: "none"`).
   - The web contract is only the rename `updateStoppedTeamRunSelections` → `updateTeamRunSelections`. SR-007's `stopWorkingMemberAddresses`, `workingMemberAddresses`, `MEMBERS_WORKING`, `MEMBER_STOP_FAILED` are gone; `RUN_ACTIVE` also means "a changed member runs".
   - Web: one editability rule per scope (`teamScopeEditable`, DS-007) and one `canSave` rule (DC-19); the confirmation has one list and Cancel / Save (DC-20); the Team badge takes the app's one activity mapping (DC-17). Product package final at design repo `personal` cdced301 (DC-01…DC-20).
2. **Three agent tools (SR-009, shaped and approved by the founder at SR-015/SR-016), all marked [tools]:**
   - `get_agent_status`, `get_agent_runtime_model`, `update_agent_runtime_model` with `target_agent_run_id` or `target_team_run_id`, `runtime_model` in `delegate_task`'s shape, and `stop_if_running` (default false).
   - At the node: `mayStop` `idle` (quiet stops; a running one refuses with `MEMBERS_RUNNING`) or `all` (the person's stops; `interrupted` reported).
   - DS-012: a whole-Team change validates, stops and writes inside the manager's root transition, so no message restarts the Team on the old choice (A-57, A-59).
   - DS-013: an individual agent is validated, stopped and saved in its lifecycle lane (A-67).
   - `DelegatedRunResolver` extracted from `TaskDelegation` (texts unchanged), with `ownRun`; `DelegatedAgentStatus`, `DelegatedRuntimeModel`; shared `runtime-model-input.ts`.
   - Scope: only runs the calling agent run delegated, on this node (DEC-015).
3. **AR-008** is addressed: Change Sequence step 8, the header and the evidence range are current.

The uncommitted step 4 code in the worktree belongs to the implementation engineer, was written to SR-007, and is paused. The spec's "Guidance For Implementation" says what of it stays and what changes; it is not part of this review.

## Approval basis

- Requirements: `requirements-doc.md` at SR-016, approved (the founder's rule SR-010, DEC-017…DEC-019; the tools in `agent-tools-proposal.md`, approved by him 2026-12-21, AC-027…AC-038).
- Product UI: approved by the founder 2026-12-21; my logic review `ui-review-sd-round-4.md` passed.

## Evidence

Read from the code: investigation notes A-57…A-70. Nothing new was run for SR-008…SR-016. Earlier: A-40 (2 tests), and steps 1–3 built and committed (5d46c4005f, 65af8eb7f3; not code-reviewed yet).

## Open risks

- FU-729-08 (the member switch's window); the quiet stop's `offline` (uncommitted, needed for `idle`); a whole-Team change waits for the members' turns to end; only the chat that delegated a run can change it.
- The manager's definition (`autobyteus-agents`, REQ-021) is a separate small change outside this repository.

## Package

`design-spec.md`, `requirements-doc.md`, `agent-tools-proposal.md`, `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md`; your `design-review-report.md` and `architecture-review-revision-record.md`; `ui-review-sd-round-4.md`; Product package `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/`.

## Route

On pass, the handoff rules decide the next recipient (the implementation engineer, who must re-read the spec: SR-010…SR-016 changed step 4). Findings come back to me.
