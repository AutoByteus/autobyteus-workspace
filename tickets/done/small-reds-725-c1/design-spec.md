# Design Spec — autobyteus-725 C1: one idle policy for delegated copies (phase C-2)

## Solution And Approval Basis

- Package `small-reds-725-c1` (carrier Task autobyteus-725, item C1 = 709; Round C's test-only tree: `small-reds-725-round-c` @ `c3407672f4`, under validation)
- Requirements basis: Round C requirements (`/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-c/tickets/in-progress/small-reds-725-round-c/requirements-doc.md`: REQ-C1, REQ-C2; DEC-C1, DEC-C4, DEC-C5, DEC-C7, DEC-C8), approved by the Solution Designer within the direction; the original rule's approved requirements (idle-shutdown-background-tasks SR-003: REQ-001..004, AC-001..007) and the Collaboration Model CM-7 unchanged
- Build gate (DEC-C5): independent architecture review → the plain-words design (`design-for-founder-c1.md`) to the PM for the founder → **his word before any product build**; the change soaks in a beta and does NOT go into the stable unless he says so
- Design status: `Ready` — architecture review **Pass** (ARCH-REV-001, 9.6/10, `design-review-report.md`), revised for AR-001..AR-004 (SR-009); the founder's word: YES, by the PM in his name (the founder on the PM's open questions, 2026-12-04: "you decide, you know best"; the PM decided C1 yes); the build starts only after beta.10 is published (the PM's merge freeze), one round, one tree, red first (Round C's four `it.fails` cases turn plain `it`)
- Authorities read (2026-12-03/04): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, `TESTING.md`

## Current-State Read (file:line on `origin/personal` @ `76049d5fe1`)

- **Agent copy:** `DelegatedRunIdleShutdown.watch` (`src/standalone-agent-run-root/services/delegated-run-idle-shutdown.ts:44-57`): every `AGENT_STATUS` running/initializing cancels, any other arms; `BACKGROUND_TASK_UPDATED` not running arms; `watch` arms at start. Fire → `shutDownIfQuiet()` in the root's gate (`:66-74`): `tryPrepareAgentRunTerminationIfQuiescent(run)`; null (not quiet) → nothing; prepared → `commit().finish()`; not accepted → a warning. Built by `StandaloneAgentRunRoot` for a delegated run (`standalone-agent-run-root.ts:120`).
- **Team copy:** `DelegatedTeamIdleShutdown.onRootEvent` (`src/agent-team-execution/services/delegated-team-idle-shutdown.ts:38-46`), fed for every member by the Team root's publisher (`root-team-run.ts:207-210`; since 688 Part B through `publisher.observe`, every event of the run); arms once at construction. Fire → `RootTeamRun.shutDownIfQuiet()` (`root-team-run.ts:440-448`): `false` both when not quiet AND when `terminate(quiet)` was not accepted (ambiguous).
- **Schedule:** `TaskExecutionIdleShutdownSchedule` (`src/agent-collaboration/execution/task/task-execution-idle-shutdown-schedule.ts`): timer mechanics only; `arm` replaces a pending timer; `onFire(reference)` is fire-and-forget.
- **Canonical status:** `LifecycleStatusEventTransformer` emits an `AGENT_STATUS` before every backend event (`lifecycle-status-event-transformer.ts:53`), so today "quiet after quiet" re-arms on any backend event while idle; that is what makes an agent's task end re-arm, the `BACKGROUND_TASK_UPDATED` branch being redundant (701 IMP-11).
- **Termination guards (unchanged):** `AgentRunTermination.tryPrepareIfQuiescent` (`agent-run-termination.ts:72-90`): no shutdown with input dispatch, an interrupt reservation, an active turn (which covers a tool call waiting for approval), a pending command, a running background task, or unsettled input admission. The Team prepares all members all-or-nothing.
- **Evidence for the change:** 701 IMP-11 (the redundant branch); Round C's rule tests (`tests/unit/standalone-agent-run-root/delegated-run-idle-shutdown-rules.test.ts`, `tests/unit/agent-team-execution/delegated-team-idle-shutdown-rules.test.ts`: 16 pass, 4 `it.fails` where the rules below differ); RC-12: passes at low load (Round A at 11; Round C R1 at 15.58: 61/61, RC-12 152 s), failed in 219's runs at loads 12-80 with the Team never stopping within 346 s; the cause was not caught (DEC-C8). A missed quiet signal after a not-quiet fire is the CANDIDATE cause, not proven.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium` — three product files (the schedule and the two owners) plus the Team root's `shutDownIfQuiet` outcome, and their unit tests; no persisted data, contract or API.
- Architectural risk: `High` — it changes the idle lifecycle (when a delegated copy or Team is shut down) of every delegated run on every node, a concurrency-sensitive path (timers against the run's gate). Hence the review and the founder's word (DEC-C4, DEC-C5).
- Escalation trigger: a validation run that shows a copy shut down while it has work, or one kept up after its work ended beyond one grace period plus one more (rule 3's bound).

## Intended Change (the policy, written once)

One idle policy shared by both owners, in the schedule's module:

| Signal | Effect |
| --- | --- |
| started (a fresh run or Team watched) | arm |
| a status change INTO quiet (idle, offline, error) from running/initializing, per agent (per member for a Team) | arm |
| quiet after quiet (the same agent or member) | nothing (today: re-arm) |
| running / initializing | cancel |
| a background task ended (`BACKGROUND_TASK_UPDATED`, status not running) | arm (the explicit owner of "one grace period after the task ends", AC-004) |
| fire → `not_quiet` | arm again, unless a signal arrived while the fire was in flight (then that signal's effect stands); so it arms again after every not-quiet fire (today: nothing) |
| fire → `not_applicable` (no live run or Team to shut down: the agent's early return, `delegated-run-idle-shutdown.ts:70`; the Team's, `root-team-run.ts:440`) | nothing (no timer on a stopped run, MP-002) |
| fire → `shut_down` | nothing. The Team's schedule is disposed with the Team (`root-team-run.ts:452`); the agent's schedule survives an idle shutdown (`standalone-agent-run-root.ts:335`: only the root's terminate disposes it), and the next watch of a restored run arms it |
| fire → `failed` (a shutdown was attempted and not accepted, or the fire threw or rejected, as the rule tests already treat it) | nothing, logged (546 Round C's lesson: a failed stop can leave the process gone; 546 FU-C3 owns that defect) |

- **Where it lives:** `TaskExecutionIdleShutdownSchedule` gains the policy. Its public surface after the change: `start(reference)` (arm at watch or construction), `observeStatus(reference, key, status)` (keeps the last status per key: the agent run's ID, or a member's run ID for a Team), `observeTaskEnded(reference)`, `dispose()`; the owner's fire callback `onFire(reference) → Promise<"shut_down" | "not_quiet" | "not_applicable" | "failed">` drives the re-arm; `cancel` becomes internal. The owners only map their event shapes to these calls (Principle 13: one owner of the policy; the owners keep their event reading and their quiet check).
- **Owners:** `DelegatedRunIdleShutdown` returns its fire outcome from `shutDownIfQuiet` (null → `not_quiet`; accepted → `shut_down`; not accepted → `failed`). `RootTeamRun.shutDownIfQuiet` returns the same three outcomes instead of a boolean (the ambiguity removed). `DelegatedTeamIdleShutdown` maps member events with the member's ID as key.
- **Unchanged:** every termination guard, the grace setting, wake on message, CM-7 (nothing hosts another run), explicit stops (Task DONE, root stop, server stop).

## Spines (AR-002)

- **Agent:** `AgentRun` event (canonical `AGENT_STATUS`, `BACKGROUND_TASK_UPDATED`) → `DelegatedRunIdleShutdown` (maps the event) → schedule policy (`observeStatus` / `observeTaskEnded`) → timer → fire → `DelegatedRunIdleShutdown.shutDownIfQuiet` in the root's gate (`tryPrepareAgentRunTerminationIfQuiescent` → `commit().finish()`) → outcome → schedule (re-arm or not).
- **Team:** member's `AgentRun` event → Team root publisher (`publisher.observe`, every event of the run) → `DelegatedTeamIdleShutdown.onRootEvent` (member run ID as key) → schedule policy → timer → fire → `RootTeamRun.shutDownIfQuiet` (materialization gate, all-or-nothing preparation → `terminate`) → outcome → schedule.
- **Schedule (bounded local spine):** signal → `arm` (replace the pending timer) | internal `cancel` → timer fires → owner's answer → `arm` on `not_quiet` only if no signal arrived since the fire began.
- **Signals while a fire is in flight:** the owner's answer is computed in its gate; a signal that arrives meanwhile acts at once (an arm sets a fresh timer, a running status cancels), and the fire's `not_quiet` answer then does not re-arm, so a running run is never re-armed by a stale answer.

## Task Design Health Assessment (AR-002)

- Change posture: `Bug Fix` (lifecycle robustness) with a cleanup. Current design issue found: `Yes`: one policy ("which signals arm the idle timer") written twice and split between an incidental mechanism (quiet after quiet) and an explicit branch (task ended): `Duplicated Policy Or Coordination` and behavior by an incidental path (Principle 13). Refactor needed now: `Yes`: the policy moves to the schedule's module, used by both owners. No deviation recorded.

## Bounds (what can a person see)

- A finished delegated run: shut down one grace period after its turn ended or its last background task ended (as approved). While a timer is pending, a missed quiet signal cannot keep it up (rule 3 arms again after every not-quiet fire). After a cancel (the run went running), the next status change into quiet arms it; on every traced path one follows a cancel (`lifecycle-status-event-transformer.ts:41-49`, `agent-run.ts:430-438`; MP-001; one path, an uncertain dispatch under compaction recovery, `agent-run.ts:408-413`, was not traced to its end).
- Never while working: shutdown still passes the unchanged guards (an active turn, including one waiting for tool approval; pending input; a running background task).
- A delegated run whose background task never ends stays up (approved: REQ-001, no time limit); rule 3 then fires once per grace period and finds it not quiet (one timer, no growth).
- Earlier than today: where today an idle copy's countdown was restarted by an event that changed nothing (a notice, a non-turn event), it is now shut down one grace period after it went quiet.

## Vocabulary (AR-004)

Code, comments and test names say "delegated run" and "delegated Team run" (`GLOSSARY.md:17`), not "copy" (the founder's plain-words document may keep "copy").

## Change Scope

- In scope: `task-execution-idle-shutdown-schedule.ts` (the policy), `delegated-run-idle-shutdown.ts`, `delegated-team-idle-shutdown.ts`, `root-team-run.ts` (`shutDownIfQuiet` outcome), their unit tests; Round C's four `it.fails` rule cases become `it`.
- Left alone: termination guards; lifecycle transformer; Task closure; explicit stops; the two-server test file (another Project's Task autobyteus-16 edits it: no edit here); 546 FU-C3 (AGY stop under slow `ps`).
- Follow-ups: none new.

## Removal

| Item | Why |
| --- | --- |
| The owners' own arm/cancel branching | Replaced by the shared policy |
| "Quiet after quiet re-arms" as the task-end path | Replaced by the explicit task-ended signal |
| `RootTeamRun.shutDownIfQuiet(): Promise<boolean>` | Replaced by the three-outcome answer (its callers: the Team idle schedule only; the implementer confirms by search) |

## Validation Plan

- Unit: Round C's 20 rule cases green (the four `it.fails` → `it`); the existing `delegated-run-idle-shutdown.test.ts` and Team schedule tests.
- Scripted: `task-copy-idle-lifetime.e2e.test.ts` (Agent, Team, Org roots; AGY scripted) green.
- Live (load ≤ 40): 701's two gates (AGY, Claude; the 58-75 s window after a task end) and 702's suites.
- Two-server: `remote-delegation-two-server` RC-12 in a later run; under load, the run that failed before is expected to pass with rule 3 (evidence for the candidate, not proof).
- Beta soak before any stable.

## Risks

- Timing: a copy may idle out earlier than today where idle-time events restarted its countdown (accepted: the approved rule is "one grace period after quiet").
- Rule 3 on a copy with a never-ending task: one fire per grace period (default 10 minutes), bounded.
- Concurrency: the fire's outcome is computed in the owner's gate (agent: root gate; Team: materialization gate), as today; the re-arm happens after the gate's answer, never inside it.
