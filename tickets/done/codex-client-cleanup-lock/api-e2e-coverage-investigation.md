# API/E2E Coverage Investigation — codex-client-cleanup-lock (autobyteus-43)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

All ticket paths are under `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved SR-001; SR-002 sharpened the Codex CLI contract row and AC-006)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-003, `Ready`)
- Supplemental Task Artifacts: `probes/manager-lock-probe*.mjs`, `probes/close-probe.mjs`, `probes/fake-codex-wrapper.mjs`, `probes/wrapper-form-probe.mjs`, `evidence/codex-stop-forms.log`, `evidence/incident-timeline.md`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-003)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002 Pass, 9.5/10)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review pass CRR-002 (reviewed route, `Medium` + `High`)
- Prior Investigation Reviewed: None
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- REQ-001/AC-001: a start during a close waits for it, then a new generation. REQ-002/AC-002: after the process exits, the next run starts a new generation whatever old holders do. REQ-003/REQ-004/AC-003..AC-006: the old app-server (whole process group on POSIX) is ended, forced when needed, and proven gone before a successor; otherwise an actionable refusal re-evaluated every attempt. REQ-005: a run whose app-server is gone can be resumed. REQ-006/AC-008: `[CodexAppServerClientManager]` lines `generation-exited-unexpectedly`, `generation-close-failed`, `generation-forced-exit`, `start-waited-for-previous` (warn), `start-refused` (error) with `cwd`, pid, `code`/`signal`, `holders`, `waitedMs`, `cause`.
- AC-007 (API/E2E): a real server, two Codex runs in one folder, one in an active turn; `kill -9` of the app-server; both runs answer again; no "unresolved cleanup", no "still owns preparation".
- Design: DS-001 (slot / `retiring` / predecessor wait), DS-002 (unexpected close → retire, log, immediate close when the group lives on, N-1), DS-003 (client stop: stdin EOF + SIGTERM to the group, SIGKILL to the group at 2 s, gone = leader exited and group empty, latched), DS-004 (release scope accepts gone; `startThread` retries a failed leftover cleanup).
- Implementation handoff Legacy/Compatibility and Persisted Data sections: clean (`None`, `Not Affected`).

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001 (resume a run whose process died), SCN-002 (process exits on its own), SCN-003 (start during a sibling's close, where timing produces it), SCN-005 (log). SCN-004 (close cannot confirm / startup hangs / refusal) is reachable only with a process that survives SIGKILL or a hung startup: the unit and AC-006 cases cover it (reused).
- Real-use scenarios added from the implemented behavior, each with its real trigger:
  - SCN-002w: the same crash in the Codex **wrapper form** (codex.js spawning the native binary: Node without `process.execve`, and always on Windows). The realistic crash is the native process dying (OOM killer, crash); then the wrapper mirrors the signal and exits. Trigger: `kill -9` of the native child.
  - SCN-002x: the wrapper leader alone dies while its native child lives on (`kill -9` of the wrapper pid; the contract row says this does not reach the native process). The runs keep a working app-server, and the generation's later close must still end the orphaned native process (AC-006 (c)/(d) with the real codex.js).
  - The wrapper form is arranged with the real codex.js under the host Node with `process.execve` removed by a `-r` preload (the code path codex.js takes on older Node), not a stand-in.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived`: None.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 start during close waits | Changed | AC-001, IMP-02, IMP-06 | Unit reused; live log where timing produces it |
| BEH-002 lost process frees the folder | Changed | AC-002, IMP-02, IMP-06 | Live AC-007 (both launch forms) |
| BEH-003 group stop and exit proof | Changed | AC-003..AC-006, IMP-01, IMP-05, IMP-07 | Reused units/integration; live: group empty after the crash and after the final close |
| BEH-004 resume after the process died | Changed | IMP-03 | Live: the busy run resumed through restore (`startThread`) |
| BEH-005 lifecycle log | Added | IMP-02 | Live server log |
| BEH-006 other runtimes | Preserved | untouched | Out of scope |
| Preserved: one generation per folder, close on last holder, server shutdown closes all | Preserved | design | Live: one leader per folder; leader gone after the last run stops; teardown |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Manager generations, thread manager retry, release scope | Unit tests with fake clients | Real interleaving of a real crash with runs, the router and the thread manager | Live built server |
| API / transport / contract | Yes | Agent WebSocket outcomes after a crash; refusal text through the existing error path | — | What the user's next message gets | Live built server (WS + GraphQL) |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | Error text only, unchanged path | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | Detached Codex process group, stop, exit proof | AC-006 with stand-ins; real Codex idle close (IMP-07) | Real Codex crash mid-turn with command children; the real wrapper form | Live built server + process observation |
| Persisted-data transition | No | `Not Affected` | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Codex CLI 0.171.0 (both launch forms) | — | Real codex.js wrapper behavior | Live |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`, branch `codex/codex-client-cleanup-lock`, commit `7d4e6d0af1` (source = `d42eee50cb`).
- Project type and runtime stack: pnpm monorepo; `autobyteus-server-ts` (Node 22.23.5, Fastify, vitest); Codex CLI 0.171.0 (`/usr/bin/codex` → codex.js, execve form on this Node).
- Project testing guideline path(s): `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/TESTING.md` (no closer `TESTING*.md` under `autobyteus-server-ts`).
- Conflicting, missing, or unclear project instructions: none. The worktree's `dist` was built before `d42eee50cb`: rebuilt (`pnpm -C autobyteus-server-ts build`) before any built-server case.
- Changed build-input paths: none of the TESTING.md fresh-start list (`git diff --name-only origin/personal...HEAD` changes only `autobyteus-server-ts/src/**`, `autobyteus-server-ts/tests/**`, `docs/design-cases.md`, `tickets/**`) → no fresh-start build.
- Required environment variables or secrets available: `Yes` — the host's Codex login (`~/.codex/auth.json`, linked into a throwaway `CODEX_HOME`); no vault key needed.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Environments, credentials and data | Clean env, signed-in CLIs need the real `HOME`, built-server helpers attach the credential, gates | `env -i PATH HOME USER LOGNAME TMPDIR RUN_CODEX_E2E=1 pnpm -C autobyteus-server-ts exec vitest run <file> --no-watch`; `startBuiltTestServer` |
| `TESTING.md` § Live Codex model / Test-only runtime CLI settings | Model and CLI isolation | `gpt-6.1-terra` (or `CODEX_E2E_MODEL`), throwaway `CODEX_HOME` with a link to `auth.json`; `CODEX_APP_SERVER_COMMAND` for the wrapper form |
| `tests/e2e/runtime/lost-session-renewal-live.e2e.test.ts` | Pattern for a live built-server Codex suite | `createRun`, `open`/`talk` over `/ws/agent/<id>`, `terminateAgentRun`, `server.output()` as the server log |
| `src/runtime-management/codex/client/codex-app-server-launch-config.ts` | Launch command/args | `CODEX_APP_SERVER_COMMAND` replaces `codex`; args `app-server -c agents.enabled=false` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `startBuiltTestServer` (test-owned data root under `tests/.tmp`, own SQLite file, loopback port) | One per describe (execve form, wrapper form) | helper's `waitForServer` | `server.stop()`, `removeOwnedTestRuntime` |
| Codex app-server | the shared test workspace folder | spawned by the server | detached group (pgid = pid) | `ps` shows the leader with the folder as cwd | runs terminated → generation closed; server stop |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Two Codex runs in one folder | GraphQL `createAgentDefinition` + `createAgentRun` with the same `workspaceRootPath` | Test-owned data root and `CODEX_HOME`; the user's `~/.codex` only read through the `auth.json` link | Removed with the runtime root |
| A busy turn | The agent runs `sleep 120` with its shell tool (auto-execute on) | Kills only processes whose parent is this test's server | Processes checked gone |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/runtime-management/codex/client/codex-app-server-client-manager.test.ts` | Slot/retiring, predecessor wait, refusal, N-1, exact log lines | AC-001..AC-005, AC-008, AR-001, AR-005 | Still Valid | IMP-02, CRR-002 | Rerun (AE-01) |
| `tests/unit/runtime-management/codex/client/codex-app-server-client.test.ts` | Spawn, `isGone` latch, stop, Windows logic | AC-006, RSK-002, RSK-004 | Still Valid | IMP-01 | Rerun (AE-01) |
| `tests/unit/agent-execution/backends/codex/thread/codex-thread-manager-lost-process.test.ts` | Release scope accepts gone; `startThread` retry; live preparation still refused | REQ-005, BEH-004 | Still Valid | IMP-03 | Rerun (AE-01) |
| `tests/unit/available-agent-runtimes/available-agent-runtimes-concurrency.test.ts` | `holdClient` without the null path | AR-003 | Still Valid | IMP-03 | Rerun (AE-01) |
| `tests/integration/runtime-management/codex/client/codex-app-server-client.integration.test.ts` | AC-006 (a)–(d) with real child processes; live client start/close | AC-006, REQ-003 | Still Valid | IMP-05, IMP-10 | Rerun (AE-02) |
| Tests asserting the removed behavior (`unresolved cleanup`, startup-pending race, manager `onClose`) | — | — | None remain | `grep` of `autobyteus-server-ts/tests`, gated files included; server typecheck (IMP-08) | None |
| A real crash with real Codex runs on a real server | Not covered by any test | AC-007, REQ-005, AC-008 | (gap) | — | Add Durable Coverage (AE-03, AE-04) |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| AE-01 | AC-001..AC-006, AC-008, REQ-005 | Manager, client, thread manager units | Existing Test | `pnpm exec vitest run` on the four unit files (autobyteus-server-ts) | Independent rerun on the validated commit |
| AE-02 | AC-006 | Client stop against real processes, live client | Existing Test | `RUN_CODEX_E2E=1 pnpm exec vitest run tests/integration/runtime-management/codex/client` | Same |
| AE-03 | AC-007, REQ-002, REQ-005, AC-008, preserved one-generation/close-on-last-holder | Built server + real Codex (execve form) | Durable (gated live) | New `tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts` LP-01: runs A and B share a folder and its app-server; B busy in `sleep 120`; `kill -9` the app-server leader; B's turn fails; log line; the group is emptied without a new message; A answers; B is stopped and resumed (restore path) and answers; a new single leader; no "unresolved cleanup"/"still owns preparation"; after both runs stop, the leader is gone | AC-007 is the critical user scenario; nothing else runs it |
| AE-04 | AC-007, REQ-002, REQ-005, AC-008, AC-006 (real wrapper) | Same, wrapper form | Durable (gated live) | Same file, LP-02 with `CODEX_APP_SERVER_COMMAND` = real codex.js under Node without `execve`: `kill -9` the native child (crash) → recovery as LP-01; then `kill -9` the wrapper leader alone → the runs still answer; stopping both runs ends the orphaned native process | The wrapper form is the Windows/older-Node path and the stop's hardest case |
| AE-05 | REQ-005, AC-007, AC-008 | Same, input in flight | Durable (gated live) | LP-03 (added during execution): the app-server dies while B's `turn/start` is pending (fault-injecting launch command around the real Codex); both runs answer, B after a resume; the exit line is asserted in every case (AC-008) | AE-06 showed a crash mid-turn recovers on base too; the incident's lock needs an input whose outcome is unknown |
| AE-06 | Regression proof | The suite on the base code | Temporary Probe | `dist` copy with the 7 base modules (`AE-06-transpile-base.mjs`), swapped in and restored | Shows the durable suite catches the incident |
| AE-07 | — | Server typecheck gate | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | The new test file is under the gate |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| AE-03, AE-04, AE-05 | `autobyteus-server-ts/tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts` (gate `RUN_CODEX_E2E=1`) | The incident is a real crash under real runs. Unit tests replace the client and the thread router; the regression that locked folders lived in the interplay of the real client close event, the router's run cleanup and the manager. A gated live suite re-proves it whenever the Codex CLI or this code changes. |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order and commands: rebuild `dist`; per describe: throwaway `CODEX_HOME` (`auth.json` link), optional wrapper script, `startBuiltTestServer` with that environment.
- Environment choices that materially affect the run: real `HOME`/`USER`/`LOGNAME` (TESTING.md, CLI login); auto-execute on (the busy command runs without an approval).
- Health / readiness checks: run creation over GraphQL; `CONNECTED` on the agent socket; turn ended (`TURN_COMPLETED`).
- Requirement-linked journeys: AE-03, AE-04.
- Evidence to capture: case summaries (pids, group members before/after, log lines, answers) through `CODEX_LOST_PROCESS_E2E_EVIDENCE_DIR`; the vitest output.
- Owned processes and temporary state to clean up: the server, its Codex processes (verified gone), the runtime root and database.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Windows stop (`taskkill /T /F`) | No Windows host (RSK-002) | Logic unit-tested only | No | Already a recorded risk |
| A process that survives SIGKILL / a hung real startup (SCN-004 live) | Cannot be produced by real Codex; covered with stand-ins (AC-006, units) | Low | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (add AE-03/AE-04)
- Reroute Required Before Validation Execution: `No`
- Update (round 1, during execution): LP-02's second half follows Codex's real orphan behavior (native exits when its wrapper dies); AE-05/AE-06/AE-07 added.
- Notes: RSK-003 (Codex in its own session on a dev server) is a recorded design consequence; not a case.
