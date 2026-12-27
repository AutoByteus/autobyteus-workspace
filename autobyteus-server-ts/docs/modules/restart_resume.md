# Restart Resume, and Runs the Platform Stopped

## Scope

The platform continues runs that it stopped itself: after a restart (below) and after a change of a runtime's account
([After an account change](#after-an-account-change)). Both wake runs through one owner, `RunWaker`.

After any restart, every agent run that was mid-turn or waiting for a background task it started is told once, by a
**restart reminder**, that the application restarted, why, and what became of any background tasks it started: stopped
by an update or a restart, possibly still running and no longer tracked after an unexpected stop (autobyteus-448,
extending autobyteus-285).

- **Who is told.** Runs held by a collaboration root (standalone runs' agents and Team and Org members; a delegated run is one
  of these in its own root, autobyteus-461) that were `initializing` or `running`, or `idle` with a running background
  task (`AgentRun.hasRunningBackgroundTasks()`, from `runningBackgroundTaskCount` over its background-task view: AutoByteus, Claude and Antigravity report it; Codex is asked through its
  background-task view at a graceful stop only; Grok Build and DeepSeek (ACP) report none, so their runs are told only
  when mid-turn). An application's run is left out by `RunningAgents`' rule (autobyteus-80: app runs share the process
  `AgentRunManager`, so the recorder asks `RunningAgents.isOutsideCollaboration`); its application resumes it.
  System-owned runs (the Model Router agent) recover by their owners.
- **The cause** (`restart-cause.ts`): an `update` when the entry was recorded by another release than this server's; a
  `restart` after any other graceful stop (quit and relaunch, Restart server, `docker stop`/start; the node is not told
  which); an `unexpected_stop` when the previous session ended without a graceful stop (a crash, a forced quit or a
  power loss).
- **How they are told** (the user's DEC-001 B). After an update, the runs are woken: the reminder is posted as their
  first input. After any other restart, nothing is woken: the reminder rides the run's next input (from the user or
  another agent), at no cost until then.
- **Exactly once**, whichever comes first: the wake or the next input. A run whose Task is closed, or whose root is
  archived, terminated or gone, gets none.

Separately, every run a person started that was **running** at the stop comes back running, idle, without any input
(autobyteus-638, [Running runs come back](#running-runs-come-back)).

**Runs in a file share wait for it** (autobyteus-834, [File shares](./file_shares.md)). Where a run's agents work in a
shared folder, both the wake and the running-run restore wait until every such share can be used
([below](#runs-that-wait-for-a-file-share)).

Out of scope: showing the user a run that could not resume (FU-002 of autobyteus-285), a failed Docker trial that
restores a data copy (FU-003 of autobyteus-285), per-node settings (autobyteus-286), showing an agent with a running
background task as such (part 2 of autobyteus-448).

## TS Source

- `src/restart-resume/release-identity.ts` — `readReleaseIdentity()`: the server's release version from
  `dist/release-identity.json`, written by `scripts/write-release-identity.mjs` in `build:full` from the
  `autobyteus-web` package version (the release version). A server run from `src` has no stamp and never counts a
  restart as an update.
- `src/restart-resume/busy-run-record.ts` — the record's shape, tolerant reader and writer:
  `<appDataDir>/restart-resume/busy-runs.json` =
  `{ entries: [{ root, agentRunId, place, status, backgroundTasks, recordedAt, version }], shutdownAt? }`. A record of
  an earlier release (no `backgroundTasks`, no `shutdownAt`) reads with those defaults.
- `src/restart-resume/busy-run-recorder.ts` — `BusyRunRecorder`: `startSession()` (the live record) and `record()`
  (the graceful final write).
- `src/restart-resume/restart-cause.ts` — `restartCauseOf(entry, shutdownAt, currentVersion)`.
- `src/restart-resume/restart-resumer.ts` — `RestartResumer`: `takePreviousSession()` at startup and
  `resumeAfterRestart(previous)` after listening.
- `src/restart-resume/run-waker.ts` — `RunWaker`: the wake of stopped runs, whatever the reason (the order, the limit
  of 3, restore, checks and the first-input post). `root-wake-rule.ts` — `RootWakeRule`: whether a root may be woken (its
  Task, its history). `root-history.ts` — `RootHistory`: the runs as the history lists have them (a root's state, and the
  Agent and Team runs that are present, loaded or not, with the units of each present Org).
- `src/restart-resume/runtime-account-restart.ts` — `RuntimeAccountRestart`: after an account change, stops the outdated
  runs (an asking agent last) and continues the working ones. `limit-stopped-runs.ts` — `LimitStoppedRuns`: the stopped runs whose last turn
  failed at the usage limit of the account that was left, and an asking agent after any failed turn.
  `account-change-notice.ts` — the notice and its claim.
- `src/restart-resume/restart-reminder-record.ts` — `<appDataDir>/restart-resume/restart-reminders.json` =
  `{ reminders: [{ root, agentRunId, place, cause, version, restartedAt, interruptedTurn }] }` (facts; the text is built at
  delivery).
- `src/restart-resume/restart-reminder-service.ts` — `RestartReminderService`, the only owner of the reminders file:
  the pending reminders and their delivery.
- `src/restart-resume/restart-notice.ts` — `buildRestartNoticeText(...)` (one text for the wake and the next input) and
  `buildRestartNotice(...)` (the wake's SYSTEM input).
- `src/restart-resume/running-run-record.ts`, `running-run-recorder.ts`, `running-run-restorer.ts` — the running-run
  record, its only writer and its restorer (autobyteus-638, below); `concurrency-limiter.ts` — the 3-slot limiter the
  waker and the restorer use.
- `src/restart-resume/runs-back-after-restart.ts` — `RunsBackAfterRestart`: when the previous session's runs come back
  (autobyteus-834, below).
- `src/compositions/restart-resume-composition.ts` — composes the recorder and resumer around the process's run
  services, and the running-run restorer (first) and recorder (with the restorer's `pending`), with the one `RootHistory`
  that they, the waker's rule and the account restart ask. `build-studio-server.ts` creates the reminder service first and passes it to the notice slot
  (`AgentRunPlatformNotices`: runtime hand-over, then the restart reminder, then tool list, skill and background task
  notices) and to this composition.
- `src/compositions/collaboration-root-resolver.ts` — `CollaborationRootResolver.resolveOrRestore(root)`, the one
  root resolution shared with inbound remote messages: `null` means no such root here; any other failure is thrown.
- `ActiveCollaborationRootDirectory.placeOf(agentRunId)` — the active root holding a run and its place (`host` or
  `member`), from each root's `hasAgentExecution`. When several roots claim a run, it logs and prefers the host.

## Runs that wait for a file share

`RunsBackAfterRestart` groups the runs to wake and the running runs to restore by the shared folders their agents work
in (`RunOwnAgentsReader.foldersOf`, then `FileShares.availability`). Runs in no share come back at once. A group of runs
in shares is asked about every 5 s, as long as the node runs; when every share is usable the woken runs go first and then
the idle ones, so a reminder is not lost. A share that is no longer known ends the wait: its runs are left as stopped
(`its folder is no longer shared`), with their reminder for their next message. A node that stops while runs wait keeps
them in the running-run record and keeps their reminders.

## The startup order (`server-runtime.ts`)

`buildStudioServer` → `takePreviousSession()` → `runningRunRestorer.take()` → `recorder.startSession()` and
`runningRunRecorder.startSession()` → cleanup becomes `record(); runningRunRecorder.record(); app.close()` → … listen →
`recoverAfterListen` → `runsBack.run(previous)` (in the background: `resumeAfterRestart`, then
`runningRunRestorer.restore()`, for the runs that wait for no share at once) → background tasks.

The previous session's record is taken before this session records anything, so it is never overwritten; a start that
fails before the take leaves it for the next start.

## The live record

While the node runs, every 2 s the recorder lists the runs to tell (above) from the process `AgentRunManager` and
`placeOf`. It rewrites the record only when the list changed (`recordedAt` is not a change), or removes it when the
list is empty; a check during a write is skipped. So after a crash the record is at most 2 s old and has no
`shutdownAt`.

At a graceful stop the cleanup runs `record()` first, inside the 10 s shutdown bound and before any `preClose` hook, so
before anything is interrupted. It stops the checks, waits for a write in progress, adds the idle runs whose runtime
answers only through its background-task view (Codex; asked at once, at most 1 s in total), and writes the final list
with `shutdownAt` (or removes the record when nobody is to be told). `record()` does nothing before `startSession()` and
never throws.

## Taking the previous session

`takePreviousSession()` runs right after the server is built. It never throws.

1. Read the record. Missing: nothing to do. Unreadable or invalid: logged and removed.
2. Give every entry its cause and hand all of them to the reminder service as pending reminders
   (`interruptedTurn` = the run was mid-turn). The service saves them before `add()` resolves.
3. Only then remove the record. If the reminders could not be saved, the record is kept and the failure logged; the new
   session's next change rewrites the record, so that log line is the only certain outcome.
4. Prune: the pending reminders of runs whose Task is closed, or whose root is archived, terminated or gone, are dropped.
5. Return the update entries for the wake.

## Delivering a reminder

The reminder service holds each run's reminder as pending, claimed (by the wake) or in flight (as a preface). Only a
pending reminder can be taken. A newer restart replaces a run's older pending reminder, keeping `interruptedTurn` when
either had it. Every change is saved, so a reminder survives the next restart until it is delivered.

**The next input.** The service is a source of `AgentRunPlatformNotices`. When a run takes an external input (either
dispatch kind), the slot asks it after the runtime hand-over; a pending reminder becomes the input's preface (one
dispatch, one turn), the run publishes it as its system notice and memory records it. Delivered: removed. Returned (the
dispatch was not forwarded): pending again.

**The wake after an update** (`resumeAfterRestart`, in the background; it never blocks or fails startup). The
resumer names the runs and brings their reminders; `RunWaker` does the steps:

1. Roots are resumed bottom-up along `delegatedFrom` (`DelegationIndex.parentOf`, one hop): every run is its own root,
   and a root's depth is the number of recorded roots above it, so a run delegated to resumes before the run that
   delegated to it. A run's reminder lists the resumed runs it delegated to (one hop) that were accepted, whatever its
   place. Without the Task records loaded, every root is at depth 0 and no reminder lists any.
2. At most 3 posts run at once. A root waiting for the runs it delegated to holds no slot.
3. A cheap pre-filter, before restoring: skip a run that is already live, a run whose Task is closed, and a run whose
   root was stopped on purpose (`terminatedAt`), archived or deleted.
4. **Restore without posting**, through the root: `resolveOrRestore(root)`; a standalone run's agent is then made
   ready (`ensureAgentReady`); a member starts on the reminder itself. Restoring posts no input.
5. **Re-check after the restore**: the root's history must still show no `terminatedAt` and no archive. This check is
   final: archiving refuses an active run or root.
6. **Claim the reminder.** None to claim means an input reached the run first and carried it: nothing is posted.
7. **Post it as an input the run admits only as its first** (`onlyAsFirstInput`), through the root so its fences apply:
   a standalone run's agent by `root.postAgentUserMessage({ message, postOptions })`, a member by
   `root.executeAgentCommand(id, { kind: "post_message", message, postOptions })`.
8. Accepted: the claim is settled delivered. Refused (`AGENT_RUN_INPUT_NOT_FIRST`: an input reached the run first while
   the reminder was claimed) or failed: it is returned, pending again, so the run's next input carries it.

**First input only.** `AgentRunInputOptions.onlyAsFirstInput` is decided in `AgentRunInputAdmissionState.reserve`,
inside the run's dispatch queue: the input is refused with `AGENT_RUN_INPUT_NOT_FIRST` when this run instance has
already reserved or admitted any input. A restored run is a new instance, so the reminder is admitted unless something
reached the run first. A remote child's node admits its own input, so a first-input-only post to a remote child is
refused (`REMOTE_RUN_FIRST_INPUT_UNSUPPORTED`); remote children are never recorded here (each node tells its own runs).

## The reminder

A SYSTEM notice from `system.restart_resume` (DEC-003):

```
[Platform notice — application restarted]

The application restarted at 2026-11-17 22:20 UTC (reason: an update to v1.5.14).
Your previous turn was interrupted; check the results of any tool calls that were running before you repeat them.   (mid-turn only)
If you started any background tasks, the restart stopped them. Check what you still need: restart it, or continue your work.
These runs you delegated were resumed too and are working: <names>.   (the wake, when any were accepted)
```

The reason is `an update to v<version>`, `a restart`, or `an unexpected stop (a crash, a forced quit or a power loss)`.
The time is UTC for the agent (it knows no zone of the node); the conversation's notice row (`SystemTaskNotificationSegment`,
desktop and phone) shows it in the viewer's own time zone, e.g. `18 Nov 2026, 06:41 CET` (autobyteus-526,
`autobyteus-web/utils/restartReminderLocalTime.ts`); the stored and model-facing text stay UTC.
After an unexpected stop the background-task line is instead (DEC-008; a crash runs no cleanup, so a native command
group can outlive the server):

```
If you started any background tasks, some may still be running: the application stopped unexpectedly and could not stop them, and any that are still running are no longer tracked, so you will not be told when they finish. Check them (for example with `ps` and the pids you were given); stop any you still need and start them again so they are tracked, or continue your work.
```

- The wake's input: `message_id` = `restart-resume:<restartedAt>:<agentRunId>`, `dedupe_key` =
  `agent_run_input:<agentRunId>:<message_id>`: display and projection keys, not a send guard.
- Every place shows the wake the same way: `restartNoticeLifecycleObserver` publishes the run's own
  `SYSTEM_TASK_NOTIFICATION` when the input is forwarded. A reminder that rides an input is published by `AgentRun`
  when that input is forwarded. The sender is in memory's recorded set, so the reminder shows live and after a reload.
- The member handle publishes no `member_input` for a platform notice (a message carrying a platform preface, read
  before the post), so a member's window shows it once, as a system notice.

## After an account change

`RuntimeAccountRestart.restartOutdatedRuns(kind, askedBy?)` (autobyteus-498, autobyteus-959) runs after a Switch (the
page's or an agent's), after a sign-in on a listed line, before a Remove, and when a reading found another person after a
sign-in ([Runtime accounts](agent_runtimes.md#runtime-accounts)).

**The stop.** Every live run of the runtime that is outdated is stopped through its owner. Whether it was *working* is
read before the stop: `initializing` or `running`, or a background task of its own runs. An idle run is asked for its
background tasks first (Codex tells only when asked), at most 1 s; no answer counts as not working. The call answers
when the stops ended, with how many runs could not be stopped; continuing goes on afterwards and is never awaited.

**The asking agent goes last** (autobyteus-979). `askedBy` is the run whose agent called
`switch_agent_runtime_account`. When it is among the outdated runs, its stop is neither awaited nor counted: all the
others are stopped and continued at once, and the call returns, so the agent gets its tool result. Its run is stopped
when its turn has ended (read from its own events), at the latest after one minute (`ASKING_AGENT_TURN_LIMIT_MS`). A run
that is by then no longer live, or no longer outdated (switched back), is left alone. It is continued with the notice when
it was still working (the same turn or a further one, or a background task of its own), or when its turn failed.
Otherwise it stays stopped, and its next message starts it on the account in use.

A message written while the asking agent still answers goes into the running turn on Claude Code and Codex. On a runtime
that takes nothing into a running turn (Antigravity; Grok Build when its session does not accept it) it can start a turn
of its own when the answer ends. The stop cuts that turn, and the continued agent finds the message in its work journal;
the message stays visible in the chat.

A failed turn is found by running the usage-limit search once more: the run is no longer live, and the search is told that
this one asked, so any failed turn of this runtime counts for it, not only a usage limit. Which failure it was is not
known at the stop on every runtime: Codex names a usage limit in the error itself, while Claude, Grok and Antigravity send
a plain error and read the limits afterwards, for a live run only ([Run events](run_events.md)). So the agent also goes on
once on the new account after a failure that was no limit; a failure there is not taken up again. A turn the person
interrupts is not a failed one, and an agent he stops is no longer live: neither is continued.

**Who is continued.** Runs that were working when stopped, and runs that had stopped at the usage limit
(`LimitStoppedRuns`). The second are found among all the runs the history has as present (`RootHistory.present()`):
Agent and Team runs, delegated ones included, and the units of present Orgs (a unit has no history of its own). Whether a
run is loaded is not asked, so it holds after a restart too. A run there is one when it is not live, its conversation is
of this runtime and another account or person than the one in use, and its open failure is that runtime's usage limit (for
the asking agent, above: any failure of this runtime). An application's run is never continued (its application does
that). Idle agents are not woken. A run that could not be stopped is not continued.

**A run the person stopped stays stopped.** A stopped or archived run is not present, and a deleted one is in no list.
But a Team or Org run is present again as soon as it is used again, and a stopped member sits in a running Team. So an
accepted Stop of a Team run, of one Team member or of an Org run writes `stopped_turn_failure.json` (`{ "turnId" }`) into
the memory folder of each agent it ended whose last turn had failed (`TurnFailureStops`), and the finder leaves that
failed turn alone. The file holds only while that turn's failure is the open one: a message, Continue or any other new
turn makes it meaningless, so nothing deletes it, and his message or Continue still starts the run. An Agent run's own
Stop needs none: it is not present until his message starts it again. A stop for an account change, a server shutdown and
an idle shutdown write none.

The runs are woken by `RunWaker`, so the same rules hold as after an update: nothing is posted to a run that is live,
whose Task is closed or whose root was stopped or archived, and the notice is only ever its first input. A unit of an
Org is woken through its Org (`WakeTarget.org`): the Org's history answers for it, so a unit of a stopped or archived Org
is not continued, and the Org is opened before the unit, so that the Org's page shows the work and its Stop reaches it.
The failed turn is claimed (`TurnFailureClaims`) before the notice is posted, so the user's Continue, Model Routing
and the account change never continue it twice.

**The notice**, a SYSTEM notice from `system.account_change`, shown as "Account change":

```
[Platform notice — account change]

The account this agent runs on was switched or signed in again. You were stopped for it and now continue.
Your previous turn did not finish; check the results of any tool calls that were running before you repeat them.   (mid-turn only)
If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.
These runs you delegated continue too and are working: <names>.   (when any were accepted)
```

It names no account, email, organization or folder. Its `message_id` is `account-change:<changed at>:<agentRunId>`.
Where the conversation is a new one, the runtime hand-over rides in front of this input (below the row's
"Show the full message"); where the same person signed in again, the run goes on in its old conversation without one.
A message that reaches a run before the wake is the run's first input: the account change notice is then not posted,
and after a new sign-in by the same person nothing else says that background tasks were stopped.

## Running runs come back

After any restart (an update, Restart server, `docker stop`/start, a crash), every run a person started that was
running at the stop is running again, idle, with its conversation (autobyteus-638; the founder: "earlier it's idle,
after restart it's also idle"). No input is posted, so no model call happens; a restart reminder still rides the run's
next input when it was busy at the stop. Without this, an idle run stayed unloaded, `list_running_agents` did not list
it and `send_message_to` refused it, so other agents started duplicates.

- **Which runs.** Agent and Team runs a person started (`RunOwnAgentsReader.listingFactsOf(root).startedByPerson`: no
  `delegatedFrom`, no `containedIn`), whose entry agent runs: an Agent run's agent, a Team run's coordinator, with any
  live status (`RunningAgents.statusesOf`: `initializing`, `running`, `idle` or `error`; an `error` run comes back like
  the others and its start is retried). Never Org runs or their units, delegated runs (their own lifecycle), or runs
  already unloaded before the stop (they come back when their person opens or messages them, as before).
- **The record.** `<appDataDir>/restart-resume/running-runs.json` = `{ runs: [{ rootSubjectKind, rootRunId }] }`
  (`agent` or `agent_team`; one entry per root, sorted). `RunningRunRecorder` is its only writer: every 2 s it records
  `running ∪ pending` (the runs above, plus the runs the restorer has taken and not handled yet), rewriting the file
  only when the set changed and removing it when the set is empty; its first check always writes or removes, so a stale
  or invalid file never stays. Whether a person started a root is read once per root while it is live; a check skips
  its write while such a read is in flight. At a graceful stop its `record()` runs right after the busy-run record's,
  before the close, and writes the final set after waiting for the reads in flight (at most 1 s; a root left out is
  logged). After a crash the file is at most 2 s old.
- **The restore.** `RunningRunRestorer.take()` reads the file at startup, before the recorders start, without
  removing it; the taken runs are `pending`. After the update wake, `restore()` works through them, at most 3 at a time:
  history must be `present` (archived, stopped by a person or gone: skipped), a person must have started it, it must
  not run already (the wake may have restored it); then `CollaborationRootResolver.resolveOrRestore(root)`, history read
  again (a person's Archive or Stop meanwhile wins: skipped), and the entry agent made ready without input
  (`StandaloneAgentRunRoot.ensureAgentReady()`; `RootTeamRun.ensureAgentReady(coordinator)`, in the Team's gate). A run
  leaves `pending` once it is restored, skipped or failed, so a stop or crash during the restore keeps the runs not yet
  handled in the record for the next start.
- **Logging.** One line per start, `Running runs after the restart: N brought back, S skipped, F failed`, and one line
  per skip (`Running run '<kind>:<id>' skipped: <reason>`) or failure (`Running run '<kind>:<id>' was not brought back:
  <reason>`). A failure never stops the other runs or the server (DESIGN rule 7); a failed run is not tried again at
  the next start: its person brings it back by opening or messaging it.
- **Tests.** `tests/unit/restart-resume/running-run-record.test.ts`, `running-run-recorder.test.ts`,
  `running-run-restorer.test.ts` (including a stop and a crash during the restore),
  `tests/unit/agent-team-execution/teams/team-root-ensure-agent-ready.test.ts`, and the built-server E2E
  `tests/e2e/restart-resume/running-runs-built-server.e2e.test.ts` (`RUN_RUNNING_RUNS_E2E=1`: a graceful restart and a
  kill, each with an Agent run and a Team run, found by `list_running_agents` and reached by `send_message_to`, and a
  stop and a kill in the middle of the restore). Gated suites with real runtimes and a node:
  `running-runs-external-runtimes.e2e.test.ts` (scripted Antigravity with `RUN_AGY_FAILURE_E2E=1` and
  `ANTIGRAVITY_CLI_COMMAND`; the real Claude CLI with `RUN_CLAUDE_E2E=1` and the test vault; Codex with `RUN_CODEX_E2E=1`,
  whose conversation cases spend inference) and `running-runs-docker-node.e2e.test.ts` (`RUN_RUNNING_RUNS_DOCKER_E2E=1`
  and `RUNNING_RUNS_DOCKER_SERVER_PACKAGE=<folder>`: a test-owned Docker node after `docker stop`/`start` and
  `docker kill`/`start`); `restart-reminder-built-server.e2e.test.ts` RR-01 also checks that both runs are running again,
  idle, before any input.
