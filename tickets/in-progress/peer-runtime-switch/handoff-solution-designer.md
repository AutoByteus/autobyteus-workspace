# Solution Designer Handoff — autobyteus-18 (`peer-runtime-switch`), SR-001

## Result

- Classification: `Architecture Design Complete`. `task_size = Small`, `architectural_risk = Low`; direct implementation route.
- Package: `peer-runtime-switch`, Project Task `autobyteus-18` (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`).
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user.
- Approval: requirements `Approved` at SR-001 by the Solution Designer within the user's direction. The user was informed 2026-11-30 in the Solution Designer's conversation. No `Needs user` decisions.

## Original Request (Task Direction, user's words)

A run's runtime switch does not depend on who delegated it. A run delegated by a peer node, as an Agent or as a member of a Team, switches exactly as a run delegated on this node: stop it, choose another runtime and model in its settings, send a message; it continues in the same chat with the marker and earlier conversation.

Constraints:
- the delegating node can still message the run by run ID after the switch, and replies still reach it;
- application-owned and system-owned runs keep today's rule;
- no change on the delegating node.

Done when: merged into `personal`; verified with a real peer-delegated run on this node switched to another runtime and answering a message from the delegating node; worktree cleaned up; follow-ups recorded. **No release.**

## Workspace

- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch`
- Branch: `fix/autobyteus-18-peer-runtime-switch`
- Base: `origin/personal` at `393eb49593`; finalization target `origin/personal`.
- Ticket folder: `tickets/in-progress/peer-runtime-switch/`. The documents are not yet committed; commit them with the implementation.
- Dependencies are not installed in the worktree yet (`pnpm install` first, per TESTING.md).

## What To Build (summary; the design spec is authoritative)

1. `standalone-agent-run-eligibility.ts`: remove `&& !isPeerStarted(metadata)` from `canSwitchRuntime` and the now-unused import; update the doc comments.
2. `standalone-stopped-run-selection-updater.ts`: refusal text (DEC-002): "This run cannot change its agent runtime. Only a started Agent run that no application or system feature owns can."
3. `standalone-automatic-runtime-switch.ts`: header comment only.
4. Unit tests:
   - rewrite the peer assertions in `standalone-stopped-run-selection-updater.test.ts` and add AC-001, AC-002 and AC-006 checks;
   - add AC-005 (peer-started Team tree Save) in `team-run-model-selection-save.test.ts`.
5. Docs: `docs/modules/run_history.md:206-208`, `run_events.md:86`, `llm_management.md:239-241`.
6. Executable validation (API/E2E): a two-node case, using the `tests/e2e/remote-collaboration` harness with the scripted AGY CLI where possible.
   - Alpha delegates an Agent to beta.
   - Stop the run on beta, then save another runtime on beta (AC-001).
   - Alpha's agent messages the run by run ID; the run answers on the new runtime in the same chat, with the marker, and the reply reaches alpha (AC-003).
   - A message from beta's own user does the same (AC-004).
7. Real-node check after merge (requirements DEC-003): a real peer-delegated run on this node (for example `computer_use_operator_8845e931ff9f441c9cde95d54bf46c0e`, delegated from node `srv_m9VFfqY8fkw96lgKPiQBf4yFB6Et0n6X`) is stopped, switched and answers a message from its delegating node. This needs this node's app running the merged code. If the delivery engineer cannot get the delegating node to send the message, ask the user to send it from that node.

## Risks

- RSK-001: the peer-started Team case is proven by a unit test only (no such run exists on this node). Escalate as `Design Impact` if the Team Save refuses a peer-started tree.
- RSK-002: the real-node check depends on the merged code running on this node (DEC-003).

## Artifacts

- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/requirements-doc.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/investigation-notes.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/design-spec.md`
- `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/solution-revision-record.md`
- Follow-ups: none found (no `follow-ups.md` yet).

## Route

- Handoff rules applied 2026-11-30: `task_size = Small`, `architectural_risk = Low` → `/implementation_engineer` (direct implementation; independent architecture review is not required by the rules).
- Expected next action: implementation and implementation-scoped checks, then the configured code review → API/E2E → delivery chain.
