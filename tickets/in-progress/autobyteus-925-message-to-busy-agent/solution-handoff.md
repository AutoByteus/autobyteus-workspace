# Solution Handoff: autobyteus-925-message-to-busy-agent

- Result: `Architecture Design Complete`, `SR-002`
- Classification: `task_size=Large`, `architectural_risk=High` (evidence: `design-spec.md`, Task Size And Architectural Risk)
- Route: independent architecture review -> `/architecture_reviewer`
- Original request: Task autobyteus-925 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). Ryan wants a message to a busy agent read at once in the same turn; the agent, not the app, decides about its running command.
- Goal: verified in the app with a real long command on every runtime that can; merged into `personal`; cleaned up. **No release without Ryan's word.**

## Where

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent`
- Branch: `codex/autobyteus-925-message-to-busy-agent`, base `origin/personal` @ `3060fe3960571960ca11cdd7a35c0d3f3a362fa5`; finalization target `origin/personal`
- Ticket folder: `tickets/in-progress/autobyteus-925-message-to-busy-agent/` in the worktree. No product code changed; no dependencies installed.

## Approval

Requirements approved at `SR-001` by the Solution Designer within the direction, Ryan informed (2026-12-24). No supplements that define behavior. The direction asks for no user approval of the design.

## The solution in short

When a message has waited 3 seconds unread, the running shell commands are moved to the background, and again every second until it is read. One shared watch holds that rule; Claude, Grok (version 2 or later) and AutoByteus each supply their own way to move a command and to say that the message was read. One text tells the agent what still runs and how to stop it. The next command of the same step is held back until the message is read. Codex already does it. Antigravity, DeepSeek Harness and Grok 1 stay as today and are named.

## Look closely at

1. The hand-over of a running native command from its call to the process manager: no lost output, one end (`design-spec.md`, Guidance 1 to 4).
2. Which turn a message belongs to when Grok did not take it in time (DS-007, Guidance 7).
3. Whether two owners of the held-back rule are right (Overlap Check).

## Evidence and open points

- What was probed against the real programs, with results: `investigation-notes.md`, Runtime, Probe, Or Reproduction Findings; logs in `evidence/`, scripts in `probes/`. The probes ran the CLIs directly, not the full app (RSK-002).
- Not probed: Antigravity (needs Ryan's sign-in, ASM-001); WSL.
- Accepted risk: Grok's methods are not a public contract (RSK-001).
- Prerequisites: none. Follow-ups: FU-001, FU-002 in `follow-ups.md`, not sent yet.

## Expected next

Architecture review against `requirements-doc.md` and `design-spec.md`.
