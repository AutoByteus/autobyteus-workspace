# Solution Handoff: autobyteus-925-message-to-busy-agent

- Result: `Architecture Design Complete`, `SR-006` (one sentence of the Grok rule corrected for AR-008; the rest of SR-005 was confirmed in ARCH-REV-004)
- Classification: `task_size=Large`, `architectural_risk=High` (evidence: `design-spec.md`, Task Size And Architectural Risk)
- Route: independent architecture review, round 5 -> `/architecture_reviewer`
- Original request: Task autobyteus-925 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). Ryan wants a message to a busy agent read at once in the same turn; the agent, not the app, decides about its running command.
- Goal: verified in the app with a real long command on every runtime that can; merged into `personal`; cleaned up. **No release without Ryan's word.**

## Where

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent`
- Branch: `codex/autobyteus-925-message-to-busy-agent`, base `origin/personal` @ `3060fe3960571960ca11cdd7a35c0d3f3a362fa5`; finalization target `origin/personal`
- Ticket folder: `tickets/in-progress/autobyteus-925-message-to-busy-agent/` in the worktree. Steps 1 to 3 of the implementation are committed (shared admission, AutoByteus, Claude); step 4 (ACP and Grok) is committed as work in progress and waits for this revision.

## Approval

Requirements approved at `SR-003` by the Solution Designer within the direction, Ryan informed (2026-12-24). Changed since `SR-001`: what Stop does with an unread message on AutoByteus (REQ-008, UC-009, AC-010, DEC-007), and AC-008 is stricter. No supplements that define behavior. The direction asks for no user approval of the design.

## The solution in short

When a message has waited 3 seconds unread, the running shell commands are moved to the background, and again every second until it is read. One shared watch holds that rule; Claude, Grok (version 2 or later) and AutoByteus each supply their own way to move a command and to say that the message was read. One text tells the agent what still runs and how to stop it. The next command of the same step is held back until the message is read. On AutoByteus every waiting message now reaches the turn at once, so one model request takes them all. Codex already does it. Antigravity, DeepSeek Harness and Grok 1 stay as today and are named.

## What changed in SR-005

- **Wrong rule:** a prompt that Grok announces as `remote-turn-…` was to be a resent message. Grok announces its own wake-ups with the same name, so they would have opened no turn and shown no note.
- **New rule:** the start says only "client or agent", as today. While the turn expects a message, a prompt Grok starts runs in this turn. Its end tells what it was: with a real wake name it uses up nothing; ending as `remote-turn-` (`mayBeResentMessage`) it uses up one message settled as `runs_next`, and none when there is none; an undecided message stays expected (SR-006, AR-008). A `remote-turn-` announcement gives no notice.
- **Evidence:** seven cases on the real Grok 2.0.25 with a scripted model, `evidence/grok-names-*.log`, `probes/grok-prompt-names.mjs`.
- **Accepted rare case:** a goal's empty wake between a settled message and its prompt; see Risks in `design-spec.md`.

## The finding of round 2

AR-006: `queuedEntryCount`, `isInterruptRequested` and `pendingCount` are in the Removal Plan. `processState` stays because unit and live tests check the CLI process through it. My own search over every changed file added `setMcpServers?` to the plan and FU-003 to the follow-ups. Both suggestions are taken over.

## The findings of round 1

| Finding | Answer | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 | A message that waits in the AutoByteus turn frees the claim (`waiting_in_turn`); owner: the input admission | DS-009, Ownership Map, Interface Boundary Mapping, Guidance 11, Design Walk (UC-013 rows) |
| AR-002 | The resent prompt's own end signal decides, failure included | Ownership Map (`AcpTurnPrompts`), DS-007, Design Walk |
| AR-003 | `skill_update_notices.md` added | File mapping, docs row |
| AR-004 | Bytes to the log, text to the result | Data Contract (`MovedShellCall`), Guidance 1 |
| AR-005 | `onMovable` in the terminal layer; only `run_bash` uses the turn's contract | Dependency Rules, Interface Boundary Mapping |
| Suggestions | Taken over | Ownership Map (`ClaudeCommandBackgrounding`), Overlap Check |

## Look closely at

1. The rule in `AcpTurnPrompts` (Ownership Map, DS-007) against `grok-names-*.log`.
2. The accepted rare case, and why the exact alternative is worse.

## Evidence and open points

- What was probed against the real programs, with results: `investigation-notes.md`, Runtime, Probe, Or Reproduction Findings; logs in `evidence/`, scripts in `probes/`. The probes ran the CLIs directly, not the full app (RSK-002).
- Not probed: Antigravity (needs Ryan's sign-in, ASM-001); WSL.
- Accepted risk: Grok's methods are not a public contract (RSK-001).
- Prerequisites: none. Follow-ups: FU-001 to FU-003 in `follow-ups.md`, not sent yet.

## Expected next

Architecture review, round 5, of the corrected Grok turn rule against `requirements-doc.md` and `design-spec.md`.
