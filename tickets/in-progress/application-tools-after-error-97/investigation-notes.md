# Investigation Notes (autobyteus-97)

## Investigation Meta

- Package identifier: `application-tools-after-error-97`; Task autobyteus-97
- Repository mode: `Git`; worktree `autobyteus-worktrees/autobyteus-97-application-tools-after-error`, branch `fix/autobyteus-97-application-tools-after-error`
- Base: `origin/personal` @ `a7fef927d4` (fetched 2026-12-26; no newer commit when the design was finished). Finalization target: `origin/personal`
- Bootstrap: worktree created; `pnpm install --frozen-lockfile` and `pnpm -C autobyteus-server-ts run prepare:source` run. The untracked `dist/` of two SDK packages comes from that and is not to be committed.
- Current revision: `SR-005`
- Authorities read (2026-12-26): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, `reality-check.md`, `design-principles.md`; repository `AGENTS.md`, `DESIGN.md`; `TESTING.md` in parts
- Status: complete

## Initial Request

The Task's text (urgent, approved by the user). Its reading of the cause covered teams. Not checked there: how long until an idle shutdown ends the run. The attached evidence names a private application; nothing of it is copied here.

## Source Log

Server paths are relative to `autobyteus-server-ts/src/`. All `Read` unless a reproduction is named.

| Source | Finding |
| --- | --- |
| `agent-team-execution/services/team-run-service.ts:362-396` `observeTeamRunLifecycle` | `ATTACHED` once; `WORKING`/`WAITING` from the leaf statuses; `FAILED` for **every** member `ERROR`, `turn/diagnostic` included; `ATTACHED` never again |
| `agent-execution/services/agent-run-lifecycle-observer.ts:49-56` | Single agent: ignores mended errors, but at a failure it calls `close()`: later turns, status and the run's end are never reported |
| `agent-execution/events/agent-run-canonical-failure-observer.ts` | A failure is the status `error`, with the text of a terminal error just before it, or of a native turn's key problem |
| `application-orchestration/services/application-run-observer-service.ts` `handleAttached`, `handleFailed` | `ATTACHED` stores the status, clears `lastErrorMessage`, sends `RUN_STARTED` only when a launch waits for it; `FAILED` stores and appends `RUN_FAILED`. Events of a binding are handled one after another; `detachBinding` drops later ones and waits for the current one |
| `application-orchestration/services/application-run-ownership-service.ts:113-130` | The gate of every application tool call refuses unless the status is `ATTACHED`; the same file counts `FAILED` as live ownership (`NONTERMINAL_STATUSES`) |
| `application-agent-tools/services/application-agent-tool-gateway.ts:61` | Its only caller |
| `agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer.ts:52-90`, `agent-turn-lifecycle-state.ts` | A status event goes with every event. After `ERROR` the status follows it. `turn/diagnostic` leaves the status; `turn/terminal` and `runtime/terminal` make it `error`. A failed turn's `TURN_FAILED` comes before the event that ends it; while its failure is open the status is `error`, on a restored run too, until a turn starts |
| Native runtime | A failed model call is an `ERROR` `turn/diagnostic`; the failure is `TURN_FAILED`, then `TURN_COMPLETED`, then status `error`. An unknown tool name is also `turn/diagnostic`. So for a team the native failure must be read from `TURN_FAILED`, not from the `ERROR` |
| `agent-collaboration/execution/events/collaboration-agent-presentation-event-adapter.ts:85-100`, `agent-team-execution/services/team-flat-execution-callbacks.ts:56-80` | A member that cannot start, and an event the Team cannot present, are `ERROR` `runtime/terminal`, without a status event that surely follows |
| `application-platform/execution/application-execution-scope.ts:216-236`; `agent-execution/services/standalone-agent-run-lifecycle-service.ts` `resolveInputReadyAgentRun` | An input to a `FAILED` binding whose program is gone starts the run again; `followRun` gives the observer the new `AgentRun` before anything is posted |
| `application-orchestration/services/application-agent-target-authorization-service.ts` | An input to a `TERMINATED` binding is refused, so reporting such a run as ended would take the next message away |
| `application-run-binding-continuation-service.ts` | No idle timer: a run ends as idle only when the application asks. Reopen answers a `FAILED` binding as it is |

### Who reads `FAILED` / `ATTACHED`

| Reader | Effect of the change |
| --- | --- |
| Continuation (reopen, idle shutdown, switch) | None: both are live there |
| Terminal transition (`endedAs`) | A run that recovered ends as Done or Stopped; one that stayed failed as Failed |
| `application-agent-activity-service.ts` | Working / Done after recovery, instead of Failed for good |
| `application-agent-conversation-service.ts:98` (`ended = status !== "ATTACHED"`) | A run that recovered no longer reads as ended |
| `running-applications-feed.ts` | Told at working changes; a re-read follows `WORKING` |
| Orchestration recovery at server start | None: `FAILED` is open there |
| Applications (SDK) | Fewer `RUN_FAILED`; `getBinding` tells `ATTACHED` again |

## Existing Use Cases

As the requirements table; today's behavior is in the Source Log and below.

## Runtime, Probe, Or Reproduction Findings

`evidence/reproduction.test.ts.txt`, base code, 2026-12-26, 4 cases: 3 failed, 1 passed.

| ID | Scenario | Observation | Established |
| --- | --- | --- | --- |
| R-1 | Team, `turn/diagnostic` "Reconnecting... 1/5" in a turn, then a tool call | `FAILED`, `RUN_FAILED`, call refused: "is not currently attached" | Reproduced |
| R-2 | Single agent, the same | Admitted, `ATTACHED`, no `RUN_FAILED` | Reproduced |
| R-3 | Team, `turn/terminal`, next turn, tool call | `FAILED` stays, refused | Reproduced |
| R-4 | Single agent, the same | `FAILED` stays, refused | Reproduced |

**Prototype of the design** (thrown away, not a basis to copy; base code otherwise, 2026-12-26):

- R-1 to R-4 all pass; build type check clean.
- 9 test files that meet the change: 86 of 89 pass. The 3 failures are the two tests named below as asserting the old behavior (account move, 1; key problem's native team rows, 2).
- With the key-problem test running all of a failed turn's events, all its 16 cases pass, so a native member's failure is told once, with the private text removed.

**Architecture review probe** (ARCH-REV-001, run by the reviewer; `evidence/architecture-review/`): real Codex thread, converter and transformer.

| ID | Scenario | Observation | Established |
| --- | --- | --- | --- |
| R-5 | Codex, one failed turn of a team member | Two terminal `ERROR` of one turn; base and SR-002 tell `FAILED` twice, every told turn remembered: once | Reproduced |
| R-6 | Late usage-limit classification of two failed turns, team | Base 2, SR-002 4, every told turn remembered 2 | Reproduced (event order; real timing not measured) |

**After CRR-001** (the corrected rules put for a moment into the branch at `27a851b1e5`, then removed; 2026-12-26):

| ID | Scenario | Observation | Established |
| --- | --- | --- | --- |
| R-7 | Team member's Antigravity program ends in its turn (the reviewer's probe) | Base: `FAILED` with its text. SR-003: nothing. SR-004: `FAILED` with its text, once | Reproduced |
| R-8 | Team member's message fails before it was sent (the same probe) | As R-7 | Reproduced |
| R-9 | Native compaction pauses, is retried, pauses again, then the turn completes (`evidence/paused-compaction-probe.test.ts.txt`; events and snapshots written by hand after the runtime's own) | SR-004, team and single agent the same: `WAITING, FAILED` at each pause, `ATTACHED, WORKING` after each retry. The event published twice for a pause: told once. The single agent's text is empty (FU-001) | Reproduced |

- With SR-004, the reporter's own tests, the key-problem test and the team service test: 49 of 50 pass; the one that fails asserts the old row (`team-run-lifecycle-observer.test.ts:36`).
- **All senders of a run `ERROR`, read for their effect:** `terminal`: Claude, Codex (turn, app server closed, sign-in), Grok and the other ACP runtimes, Antigravity's failed result, a member that cannot start, an event the Team cannot present, the native runtime's failed recovery. `diagnostic`: Codex with `willRetry`, every other native error, a dropped display segment. None: Antigravity's program end, a message not sent. A Codex error outside any turn would name none either; its protocol always names the turn.
- Native errors sent as `diagnostic` after which the agent does not go on: the failed model call (told through `TURN_FAILED`), the paused compaction (`llm-phase.ts:267-269`), and the turn stopped by an internal error (`agent-turn-runner.ts:148-165`; R-10, DEC-006).

**After ARCH-REV-003** (`evidence/architecture-review/review-r3-results.txt`, `evidence/internal-error-turn-probe.txt`; real native agent, scripted model; 2026-12-26):

| ID | Scenario | Observation | Established |
| --- | --- | --- | --- |
| R-10 | The memory folder is not writable during a turn, then the next message | As it is: agent idle, server `running`; the next message is held back (15 s). Base team: `FAILED`; single agent and SR-004: nothing. With the error's effect `terminal` in the really built runtime: `TURN_FAILED`, status `error`, `FAILED` once with its text for both kinds; the next message is answered; `ATTACHED` | Reproduced |
| R-11 | Order of a paused compaction's events | Status `error`, `COMPACTION_BLOCKED`, `ERROR` diagnostic, `COMPACTION_BLOCKED`; told once for each pause. R-9's hand-written order was wrong, its result the same | Reproduced |
| R-12 | The memory folder is not writable while a Stop is handled | Neither `TURN_INTERRUPTED` nor an error; the server stays `running`; the next message is held back. The same before this ticket and with the corrected value (`agent-worker.ts:270-292`, FU-003) | Reproduced |

- With that value: 1123 tests of `autobyteus-ts` (agent, memory, agent integration) and 4131 of the server (agents, teams, applications, streaming, architecture) pass. No test names the old value. The trial was reverted and the package built again.
- Readers of `TURN_FAILED`, searched in the server and the web app: memory and history (a failed turn's record), conversation, the model router's own turn, the application stream. None treats an internal error as a usage limit.

- Not run: a real node; UC-005 and UC-008 (read only).
- Temporary diagnostics: the probe and the prototype were in the worktree during the runs; the probe was moved to `evidence/`, the rest removed.
- Command: `env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR=/tmp pnpm exec vitest run tests/unit/application-orchestration/<name>.test.ts --no-watch` in `autobyteus-server-ts` (Node 22).

## Existing Tests That Meet The Change

| Test | Effect |
| --- | --- |
| `tests/unit/application-agent-streaming/application-agent-account-move.test.ts` "ends the lifecycle report at FAILED…" | Asserts the fault (no report after `FAILED`): rewrite |
| `tests/unit/application-orchestration/application-key-problem.test.ts`, last block | Its team rows stop at the `ERROR`; a native failure is now told when the turn has ended: run all events |
| `tests/unit/agent-execution/agent-runs/agent-run-lifecycle-observation.test.ts`, `tests/unit/agent-team-execution/teams/team-run-service.test.ts`, `tests/unit/application-orchestration/application-run-ownership-service.test.ts` | Stay true (the gate's refusal text may need a new wording); extend |
| `tests/e2e/applications/app-pages/application-agent-conversation.e2e.test.ts` CONV-03, `…-codex-failure`, `…-switch`, `application-agent-key-problem`, `tests/integration/application-orchestration/application-run-single-stop.integration.test.ts` | Must stay green unchanged |
| `tests/e2e/applications/autobyteus-runtime/native-application-tool-search.e2e.test.ts` | Has what the real-node proof needs: a built host, a scripted model, an application with its own tools. A model that names an unknown tool produces a native mended error without a network fault |

## Persisted Data And State Facts

`__autobyteus_run_bindings` in each application's `platform.sqlite`: `status`, `lastErrorMessage`. No new value or field. `FAILED` to `ATTACHED` is a transition the code writes already (`handleAttached`).

## Overlap With Other Tickets (2026-12-26)

- **autobyteus-98** (`codex/autobyteus-98-configure-switches-running`): its design in progress changes the same places: `observeTeamRunLifecycle`, `agent-run-lifecycle-observer.ts`, `observed-run-lifecycle-event.ts` (a new phase for one agent at rest) and `application-run-observer-service.ts`. No code yet. This ticket is urgent and smaller, so it should land first; 98 then builds on the new owner.
- **autobyteus-87** (`fix/autobyteus-87-updated-team-instructions`): requirements only; nothing in these files seen.

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| RISK-001 | Risk | A status `error` can come just before its `ERROR` (a runtime's snapshot ahead of its queued events) and must not make two `RUN_FAILED` | Covered by the design's failure rules |

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related | Status |
| --- | --- | --- | --- | --- |
| `evidence/reproduction.test.ts.txt` | Solution Designer | Failing reproduction to start from | AC-001 to AC-004 | Ready |
| `evidence/architecture-review/` | Architecture reviewer | Probes and results: one `FAILED` per turn (r1); native internal error and paused compaction (r3) | AC-003, AC-005, AC-006, AC-010, AC-011 | Ready |
| `evidence/paused-compaction-probe.test.ts.txt` | Solution Designer | A paused compaction, events written by hand | AC-010 | Superseded by `review-r3.test.ts.txt` |
| `evidence/internal-error-turn-probe.txt` | Solution Designer | A turn ended by an internal error, and a Stop that cannot be recorded | AC-011, FU-003 | Ready |
| `evidence/code-review/` | Code reviewer | Probe for an error without an effect | AC-010 | Ready |
| `follow-ups.md` | All roles | Follow-ups | — | FU-001 to FU-003 |

Product design: `N/A — not applicable`.
