# API/E2E Execution Coverage Report — codex-client-cleanup-lock (autobyteus-43)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, code review pass CRR-002 on IR-002 / SR-003. Round 2: test-code review CRR-003 (`api-e2e-test-review-report.md`), TR-001 and TR-002 (Low, API/E2E-owned).
- Round 2 changes:
  - **TR-001**, option (b): the header and the helper comment no longer claim N-1. The group check runs after the recovery and does not isolate N-1's immediate close, which stays unit-proven (AE-01). Option (a) was not taken: a process-group check before the recovery cannot pass on the base code (base spawns the app-server inside the server's own group), so AE-06's base run would stop there and no longer show the incident symptom.
  - **TR-002:** `busyCommands(folder)` matches only `sleep 127` processes whose cwd is the suite's own workspace folder. The teardown kills only that set plus its own server's descendants.
- Prior round reviewed: None
- Deviations from the investigation's plan, and why:
  - **LP-02:** the second half was rewritten. Real Codex 0.171.0's native app-server ends itself about 150 ms after its codex.js wrapper dies (AE-04 probe). So "kill the wrapper alone" is one more lost process, not an orphan that keeps serving. The first iteration's expectation was the test's own error.
  - **LP-03 (added, AE-05):** an input in flight when the app-server dies, with a fault-injecting launch command. On the base code, LP-01's crash mid-turn recovers too, because the crash clears the active turn (AE-06). The incident's lock needs a run whose input outcome is unknown: its `turn/start` is pending when the process dies. That window is milliseconds wide in real use.
  - **AE-06 (added):** the new suite was run against the base code, to show what it catches.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (`autobyteus-server-ts/tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts`)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `7d4e6d0af1` (source = `d42eee50cb`) + the uncommitted new test | Linux aarch64 container, root | Node 22.23.5, vitest; `dist` rebuilt at this commit (`build-exit=0`; the worktree's earlier `dist` predated `d42eee50cb`) | — |
| ENV-2 | same | same | Built server (`startBuiltTestServer`, own data root and SQLite file under `tests/.tmp`, loopback port) + Codex CLI 0.171.0, model `gpt-6.1-terra` (medium), auto-execute on | Throwaway `CODEX_HOME` with a link to `~/.codex/auth.json`. Launch forms: default (execve); wrapper (real codex.js with `process.execve` removed by a `-r` preload); fault-injecting command (real Codex behind a forwarder that SIGKILLs both on a marked `turn/start`) |
| ENV-3 | base `b835c56f5c` (the 7 changed modules) | same | ENV-2's `dist` copy with the base modules (`AE-06-transpile-base.mjs`), swapped in for the run and restored | Regression check only |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AE-01 | AC-001..AC-005, AC-008 lines, REQ-005, AR-001/003/005, N-1 | Manager, client, thread manager, availability units | `pnpm exec vitest run` on `codex-app-server-client-manager.test.ts`, `codex-app-server-client.test.ts`, `codex-thread-manager-lost-process.test.ts`, `available-agent-runtimes-concurrency.test.ts` | ENV-1 | Pass | `AE-01-units.log` | `Test Files  4 passed (4)`, `Tests  35 passed (35)` | — |
| AE-02 | AC-006 (a)–(d), REQ-003 | Client stop against real processes; live client and manager | `env -i … RUN_CODEX_E2E=1 pnpm exec vitest run tests/integration/runtime-management/codex/client` | ENV-1 + real Codex | Pass | `AE-02-client-integration.log` | `(c) reaches the native child behind a forwarding wrapper…` ✓, `(d) stops the remembered group after its leader exited…` ✓; `Tests  8 passed \| 4 skipped` | The skipped file has its own gate (native multi-agent), out of scope |
| AE-03 | AC-007, REQ-002, REQ-005, AC-008; preserved: one app-server per folder, closed by its last holder | Built server + real Codex, execve form | LP-01 of the new suite: runs A and B in one folder share one app-server. B is busy in `sleep 127`, then `kill -9` the leader. B's turn ends with `CODEX_APP_SERVER_CLOSED`. A answers. B is stopped, resumed and answers. One new app-server serves the folder; the incident refusals are absent; the exit is logged; the old group is empty; stopping both runs closes the new app-server | ENV-2 | Pass | `AE-03-05-live-suite-final-run.log`, `AE-03-LP-01-execve-summary.json` | `✓ … LP-01 …`; `generation-exited-unexpectedly runtime=codex_app_server cwd="<RUNTIME_ROOT>/shared-workspace" pid=… code=null signal=SIGKILL holders=2`; `answerA`/`answerB` `OK`; `commandsBefore` shows `sleep 127` in its own group (pgid ≠ leader) | Codex runs commands in their own process groups, so the app-server's group held only the leader. N-1's immediate close had nothing left to stop (unit-covered, AE-01) |
| AE-04 | AC-007, AC-008, REQ-002; Codex CLI contract (wrapper form) | Same, real codex.js wrapper form | LP-02: the native child dies behind codex.js (crash/OOM); codex.js mirrors SIGKILL; the same recovery as LP-01. Then `kill -9` of the wrapper alone: the orphaned native process ends itself; the exit is logged; both runs answer on a third app-server; stopping both runs closes it | ENV-2 | Pass | `AE-03-05-live-suite-final-run.log`, `AE-04-LP-02-wrapper-summary.json`, `AE-04-wrapper-orphan-probe.log` | two `generation-exited-unexpectedly … signal=SIGKILL holders=2` lines (old wrapper, then new wrapper); all answers `OK`; probe: `kill -9 wrapper` → `close null SIGKILL` → `native … gone` within ~0.5 s | Iteration 1 assumed the orphan keeps serving (test error); the probe shows Codex's native process exits when orphaned |
| AE-05 | REQ-005, AC-007, AC-008 | Same, input in flight | LP-03: runs A and B share one app-server. B's message carries a marker; the launch command SIGKILLs Codex and itself when that `turn/start` arrives, so B's input outcome is unknown. A answers; B, stopped and resumed (`startThread` retries the leftover cleanup), answers; logged; group empty; last holder closes | ENV-2 | Pass | `AE-03-05-live-suite-final-run.log`, `AE-05-LP-03-input-in-flight-summary.json` | `lostOutcome`: `AGENT_COMMAND_ACK accepted`, then `ERROR CODEX_APP_SERVER_CLOSED`; `answerA`/`answerB` `OK`; `exitLine … signal=SIGKILL holders=2` | The fault-injecting command runs the real Codex unchanged; it only makes the crash land on a pending input |
| AE-06 | Regression proof of AE-03..AE-05 | Same suite on the base code | `dist` copy with the 7 base modules; LP-03 and LP-01 run against it; `dist` restored | ENV-3 | Pass (the suite catches the incident) | `AE-06-base-regression-check.log`, `AE-06-transpile-base.mjs` | LP-03 on base: `LP-03 A after the loss: errors … has unresolved cleanup.`; LP-01 on base: fails only at `Timed out: LP-01: the exit is logged` | Two harness attempts (CommonJS output; a group-leader lookup that only the new code satisfies) are recorded in the progress log |
| AE-03..05 (round 2) | as above | as above | Full file rerun after the TR-001/TR-002 edits | ENV-2 | Pass | `AE-03-05-live-suite-round2-run.log` | `Tests  3 passed (3)`; the narrowed matcher found each case's own `sleep 127` (`commandsBefore`) | — |
| AE-08 | TR-002 | Suite teardown | A foreign `sleep 127` started in `/tmp`, then LP-03 run; is it alive afterwards? | ENV-2 | Pass | `AE-08-tr002-foreign-sleep-check.log` | `foreign sleep (cwd /tmp) alive after the suite's teardown: yes` | I ended the foreign sleep myself afterwards |
| AE-07 | — | Server typecheck gate (new test file included) | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `AE-07-server-typecheck.log` | `production errors: 0; test-file errors: 971 in 298 files (baseline 971 in 298 files)`; `PASS` | Ran alone. Running it concurrently with the live suite rebuilt the shared packages under the running servers (my harness error; that run was discarded and repeated) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | No (High) | AE-01 (unit, scripted ~1 s close) | Proven | Not produced live: a user-visible overlap needs another actor starting a run while the last holder's close runs (38–322 ms); the API's stop returns after the close. The built-manager probe IMP-06 also shows it |
| AC-002 | Yes | AE-01; live AE-03..AE-05 (the new lease starts while old holders remain; `holders=2` at exit) | Proven | — |
| AC-003 | Yes | AE-01 | Proven | A real Codex close that cannot confirm exit is not producible; unit verification intent |
| AC-004 | Yes | AE-01 | Proven | Same (unit verification intent) |
| AC-005 | No (High) | AE-01 | Proven | Same |
| AC-006 | Yes | AE-02 (a)–(d) with real processes; AE-04 (real codex.js wrapper: forms, signals mirrored, orphan behavior) | Proven (POSIX). Windows: logic-tested only (RSK-002, AC-006's alternate outcome) | No Windows host |
| AC-007 | Yes | AE-03, AE-04, AE-05; AE-06 shows LP-03 reproduces the incident on base | Proven | — |
| AC-008 | No (Medium) | AE-03..AE-05 (`generation-exited-unexpectedly` with cwd, pid, code/signal, holders, cause); AE-01 (exact lines of all five events) | Proven | `start-waited-for-previous`, `generation-close-failed`, `generation-forced-exit` and `start-refused` did not occur live. Real Codex left no group members to force, and no start overlapped a close. They are asserted in the manager unit tests |
| AC-009 | No | — | Solution Designer's result | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 95% | AE-01..AE-06 | AC-003..005 are unit-only by design (real Codex cannot produce them) | — |
| Changed-boundary execution directness | 75% | 95% | Real crashes of the real app-server under real runs on the built server (AE-03..AE-05) | LP-03 places the crash with a forwarder | — |
| Cross-boundary integration realism and mock gap | 70% | 95% | Client close event → router → thread cleanup → manager, all real (AE-03..AE-05) | — | — |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | Built server, throwaway `CODEX_HOME`, real codex.js for both launch forms | Root container; the wrapper form is arranged by removing `execve`, not with an older Node; Windows not available (RSK-002) | A Windows host |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | Crash mid-turn, input in flight, native death behind the wrapper, wrapper death, last-holder close, base reproduction (AE-03..AE-06) | N-1 immediate close, forced close and refusal paths are not reachable with real Codex: unit and stand-in only (AE-01, AE-02) | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No UI change; the user-visible outcome (errors and answers on the agent WebSocket) is asserted in AE-03..AE-05 | — | — |
| Durable regression coverage quality and relevance | 85% | 95% | New gated live suite (3 cases) that fails on the base code (AE-06); unit suites (AE-01) | Gated: skipped unless `RUN_CODEX_E2E=1` | — |

Overall: (95 × 6) / 6 = **95%**. No category is below 90%.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Live API` + `Lifecycle` (built server, agent WebSocket and GraphQL, process observation)
- Confidence gap or residual risk it addresses, and the expected gain: the units replace the client and the router. The incident lived in the interplay of the real client close, run cleanup and the manager. AE-03..AE-05 run that interplay, and AE-06 shows the suite catches the incident.
- Browser validation needed, and why or why not: No. The refusal text reaches the UI through the unchanged error path, and the WebSocket outcomes are asserted directly.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts` (gate `RUN_CODEX_E2E=1`; POSIX) | Added | AE-03, AE-04, AE-05 | — |

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Crash timing during a pending `turn/start` (LP-03) | Forwarder in front of the real Codex that SIGKILLs Codex and itself on a marked `turn/start` | The real window is milliseconds wide | None for the server side; Codex never sees the marked input |
| Older-Node launch form (LP-02) | Real codex.js with `process.execve` removed by a preload | This host's Node has `execve` | codex.js takes its own spawn path; same code as on older Node |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Built servers, their data roots and databases | Yes | Suite `tearDown` (`server.stop`, `removeOwnedTestRuntime`; kills any surviving descendant of its own server) | `tests/.tmp` and `db` hold no `codex-lost-process-*` entries |
| Codex processes (app-servers, `sleep 127`, wrappers, forwarders) | Yes | Ended by the server/suite | `ps` shows none (the host's own Codex daemon and the :8000 server are untouched) |
| `autobyteus-server-ts/dist` swap (AE-06) | Yes | Restored in a trap | `generation-exited-unexpectedly` present in the restored `dist` |
| `/root/.autobyteus-e2e/ae43/` (probe, base `dist` copy, logs) | Yes | Removed after the test review passes | Kept until then (rerun inputs) |
| Foreign `sleep 127` of AE-08 | Yes | `kill` | Done |

## Latest Authoritative Result

- Result: `Pass`, final confidence 95%.
- Criteria not proven, parts only the user can check, or accepted as unverified risk: none. Windows stop logic-tested only (RSK-002, already recorded upstream).
- Evidence decisions requested: None.
- Next recipient from `get_handoff_rules`: `/code_reviewer`, for proportional test-code review.
- Notes:
  - **Observations for the docs sync** (`docs/modules/codex_integration.md`, already noted by code review):
    - Real Codex runs shell commands in their own process groups.
    - Its native app-server exits by itself when its codex.js wrapper dies.
    - A crash mid-turn recovered on the base code too. The incident's lock needs an input whose outcome is unknown, such as a crash during a pending `turn/start` (AE-06).
  - **Host note:** the standalone AE-04 probe ran Codex with the host's default `CODEX_HOME` and sent only `initialize` (no thread or session). The suite itself uses a throwaway `CODEX_HOME`.
