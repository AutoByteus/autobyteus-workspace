# API/E2E Execution Coverage Report: autobyteus-49

## Round

- Coverage investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1, implementation handoff IR-001 (direct route)
- Prior round reviewed: none
- Base merged since the prior round: `No` (origin/personal is ahead and deliberately not merged; the merge is held)
- Deviations from the investigation's first plan, and why:
  - API-07 ran the built server and its workers on the desktop's Electron binary, not as a packaged isolated instance:
    this host has no C toolchain for the desktop build's native rebuild.
  - A control run was added to API-06: the standalone run on the base's engine files.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-49-app-log-without-answers/tickets/in-progress/autobyteus-49-app-log-without-answers/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `abfd399c50` (server `dist` built from it; later commits are ticket documents) | Linux 7.0.0-48 | Node 22.23.2, built Studio server | `env -i`, temporary HOME, fresh data folder, umask 022, scripted OpenAI-compatible model announced as an LM Studio host |
| ENV-2 | same | same | Standalone host started by `autobyteus-app start` (devkit of the worktree) | same, own data folder |
| ENV-3 | same | same | Electron 42.11.16 as Node 24.19.0: server and workers (`ELECTRON_RUN_AS_NODE=1`) | same as ENV-1 |
| ENV-4 | engine files of base `0b243f0d3e` inside the ENV-2 build (restored afterwards, checksums match) | same | as ENV-2 | control only |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | UC-001, 002, 004, 005; AC-001, 002, 005, 006, 007 | Unit, architecture, real-worker integration | Reused `IMP-03` | — | `Pass` | — | — | Same code commit. 879 of 880; the one failure is `NAS-86`, known and left red on purpose (FU-002) |
| C-02 | static | Typechecks, gates | Reused `IMP-02`, `IMP-06` | — | `Pass` | — | — | Code unchanged since |
| C-03 | UC-004; AC-005 | Built server, six app-config suites | Reused `IMP-04` | — | `Pass` | — | — | 33/33 on `abfd399c50` |
| C-04 | every ticket | Script, web, harness, core tests of `others` | Reused `IMP-05` | — | `Pass` | — | — | `abfd399c50` only removes unused engine members, which these do not load. `test:native-input-history` does not load, on the base too (autobyteus-823 FU-001) |
| C-05 | UC-001 | Built server, application-pages e2e | `env -i … vitest run tests/e2e/applications/app-pages tests/e2e/runtime/app-pages --no-watch`; the failed file again alone | ENV-1 | `Pass` | `C-05-app-pages-e2e.log`, `C-05-key-problem.log` | `Tests  55 passed \| 6 skipped (61)`, then for the failed file `Tests  4 passed (4)` | First run: one file failed in its own setup (umask 0002, FU-005); 4/4 under umask 022, so 59 passed. Two live-gated files (Claude, Codex) skipped |
| C-06 | every ticket | Module cycles | `pnpm check:module-cycles --ticket` | ENV-1 | `Pass` | `C-06-module-cycles.log` | `result: no new reciprocal folder pair (exit 0)` | — |
| API-01 | UC-001; REQ-001; AC-001 | Studio: page routes, notification and application sockets, call into AutoByteus | `API-probe-message-channel.mjs studio` | ENV-1 | `Pass` | `API-01-studio-run.log`, `API-01-studio-server.log` | `PASS API-01 Studio: no file under any logs folder holds a mark of an answer, notification, frame or call`, and the four `arrives` lines above it | 84 log files searched, `server.log` among them; the same search finds the printed line |
| API-02 | UC-002; REQ-002; AC-002 | Studio: worker logs | same run | ENV-1 | `Pass` | `API-01-studio-run.log` | `PASS API-02 Studio: the error's stack is in worker.stderr.log`; the two worker logs are printed whole after `----- Studio (worker.stdout.log), whole file -----` | — |
| API-03 | UC-005; REQ-005; AC-006 | Studio: large and unterminated-output answers | same run | ENV-1 | `Pass` | `API-01-studio-run.log` | `a 3600000-byte multi-byte answer arrives identical \| 390 ms`; `an answer right after output without a line break arrives identical \| 182 ms` | — |
| API-04 | UC-002; REQ-002; AC-007 | Studio: package reload, AutoByteus quit (SIGTERM), AutoByteus killed (SIGKILL) | same run | ENV-1 | `Pass` | `API-01-studio-run.log` | `PASS API-04 host killed: onStop finished every step and the worker exited 0`; `SUMMARY studio: 26 passed, 0 failed` | The same for reload and quit, with what `onStop` printed in the logs |
| API-05 | UC-001, 005; AC-001, 006 | Standalone host | `API-probe-message-channel.mjs standalone` | ENV-2 | `Pass` | `API-05-standalone-run.log`, `API-05-standalone-server.log` | `PASS API-05 standalone: no file under any logs folder holds a mark`; `PASS API-05 standalone: the terminal holds no mark` | — |
| API-06 | UC-002; AC-002 | Standalone: logs, terminal, Ctrl-C | same run; control run with the base's engine files | ENV-2, ENV-4 | `Pass` | `API-05-standalone-run.log`, `API-06-standalone-terminal.log`, `API-06-base-standalone-run.log` | `PASS API-06 standalone: the error's stack is also in the terminal`; `SUMMARY standalone: 19 passed, 0 failed`; in both runs `OBSERVED standalone Ctrl-C: stop-steps.log=""` | After Ctrl-C the app's `onStop` does not run, on this build and with the base's engine files alike: old behaviour, FU-004. The control also shows the search finds the leak (`FAIL API-05 … answer in applications/configuration-probe/logs/worker.stdout.log`) and the broken multi-byte answer (`3600096-byte … FAIL`) |
| API-07 | UC-001, 002; AC-001, 002, 006, 007 on the desktop's runtime | Server and workers on Electron's Node | `ELECTRON_RUN_AS_NODE=1 <electron> API-probe-message-channel.mjs studio` | ENV-3 | `Pass` | `API-07-desktop-runtime-run.log`, `API-07-desktop-runtime-server.log` | `node v24.19.0, electron 42.11.16`; `SUMMARY studio: 27 passed, 0 failed` | The packaged desktop app itself was not launched |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (both hosts) | Yes | API-01, API-05, API-07, C-01 | `Proven` | — |
| AC-002 (standalone terminal included) | Yes | API-02, API-06, API-07, C-01 | `Proven` | — |
| AC-005 | Yes | C-01, C-03 | `Proven` | — |
| AC-006 | Yes | C-01, API-03, API-05, API-07 | `Proven` | — |
| AC-007 | Yes | C-01, API-04, API-07 | `Proven` | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 98% | AC-001 and AC-002 ask for real runs: none after C-01..C-06; API-01..07 give them on both hosts | Criteria name no platform; other operating systems below | — |
| Changed-boundary execution directness | 90% | 98% | The new pipe under Studio, standalone and Electron's Node | Linux only | A run on macOS or Windows |
| Cross-boundary integration realism and mock gap | 85% | 98% | Real server, host, devkit command, page routes and sockets, agent run | The model provider is scripted; it is beyond the changed boundary | — |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | Fresh data folders, two Node runtimes, the app imported as a user imports one | macOS and native Windows not run; FU-003 is reasoned for native Windows | A Windows machine |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | Reload, quit, kill; large and cut answers; failing request; base control | Ctrl-C does not reach `onStop` (old, FU-004) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 92% | The page's own requests and sockets; the desktop's runtime | No rendered page (no web code changed); packaged app not launched | A packaged desktop run |
| Durable regression coverage quality and relevance | 95% | 95% | The real-worker test fails 3/3 on the base and passes now | `server.log` and the two hosts are not held by a durable test | — |

- Overall post-repository confidence: 84%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: nothing was run on macOS or Windows; on a natively run Windows server, messages sent in the last moment before the worker exits may be lost (FU-003, reasoned, not observed)

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API`, `CLI` (devkit), `Lifecycle`, `Project Desktop Validation` (runtime level)
- Confidence gap: AC-001 and AC-002 ask for real runs on both hosts, and no repository test runs a server, a standalone host or Electron's Node with the new pipe
- Browser validation needed: no. No web, SDK or page-route code changed; the probe makes the page's requests and sockets

## Desktop Application Validation

- Approach executed: API-07 (see deviation above)
- Shell-specific or lifecycle behavior: API-07; web-equivalent: none changed
- Effect on any already-running desktop application: `None` (own processes, data folder and ports; no window)
- Behavior not directly proven: the packaged app's own launch of its server. The shell starts it with piped output, as the run did; the consequence for this change is small

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (SR-004, DEC-004)
- Representative existing data used: none needed; output goes on to the same two files
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch or compatibility fallback observed: `No`
- Residual: a log written by an earlier release keeps the answers it holds (decided)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | Scripted OpenAI-compatible endpoint | The change is between the worker and the host; no key is needed | None for this change |
| Agent CLIs in C-05 | The suites' own fakes | As the suites are written | None for this change |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe script | Yes | Kept in `evidence/` as the rerun script | Committed |
| Base engine files put into the built server (API-06 control) | Yes | Restored from a copy | Six checksums match |
| One temporary `console.log` in `secret-vault-bootstrap.ts` (C-05 cause) | Yes | `git checkout` of the file | Tree has no source change |
| Electron runtime, data folders, logs in my scratch folder | Yes | Folder removed | Done |
| Servers, hosts, workers | Yes | Stopped by the probe | None left running |
| `chmod g-w` on the worktree's own test database | Yes | Left | Harmless generated file |

## Preliminary Classification

- What each failing case's test really held, delayed or scripted: `None` (no failing case)

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: the merge into `origin/personal` is held until the Project Task Manager clears it; no release; the branch is not pushed. Follow-ups added: FU-003, FU-004, FU-005
