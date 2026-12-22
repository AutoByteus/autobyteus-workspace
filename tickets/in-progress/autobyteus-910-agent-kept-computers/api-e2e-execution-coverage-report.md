# API/E2E Execution Coverage Report: autobyteus-910 (agents keep computers)

**Result: Fail.** On the real Computer Engine, a sign-in made just before the computer is stopped is lost (AC-001, critical). Files are kept.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; code review pass `CRR-001` on `IR-001`
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-13 added: a temporary probe to find what loses the sign-in.
  - API-01 ran twice. The first run failed on a wrong assertion of mine (a `node: null` field that agent tool results leave out); the assertion was corrected and the whole set rerun.
  - API-11 was launched three times; only the third counts. No product code was involved in the first two.
    1. The test catalog was unreachable: the packaged app cannot decode the EC certificate the test helper makes with the macOS `openssl`. The journey now serves the same catalog with an RSA certificate.
    2. My driver read the tile while it still said "Stopping…", and the scripted agent's `CALL_TOOL` reported no tool step, so the refresh on a settled call could not run.
    3. The scripted agent (patched in the scratch clone only) reports the MCP step as AGY does; the journey measures the tab with the screen connected and disconnected.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers/tickets/in-progress/autobyteus-910-agent-kept-computers/evidence`
- Requirements basis: SR-011 at the start; SR-012 (`7d5eb835b2`, committed during the round) adds only a beta release to the ticket (DEC-016). No behavior changed.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` to this result (a `Fail` asks for failure-origin review); `Required` when the result is `Pass`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `f5d73616c7` plus this round's test changes | macOS arm64 | Node 22.23.1; real Computer Engine (`computer-engine` at `16d283b`: Lima 2.3.1, Ubuntu 26.04.1 VM, Docker 29.10.2); plain image `autobyteus/chrome-vnc@sha256:665ba198…` | clone `/private/tmp/910e` (data root at most 65 bytes); test-owned node, data root, HOME and LIMA_HOME; agents are the scripted AGY fixture |
| ENV-2 | same | macOS arm64 | Node 22.23.1, vitest | `env -i`, temporary HOME, host `docker` blocked, no live gates |
| ENV-3 | same | macOS arm64 | test engine from `helpers/test-engine-host.mjs` | own folders and Docker; removed after use |
| ENV-4 | same | macOS arm64 | Google Chrome through `playwright-core`; web mobile build | `env -i`, temporary HOME, host `docker` blocked |
| ENV-5 | same | macOS arm64 | packaged desktop app built from the clone (`1.5.20-beta.8`), isolated instance | data root `/private/tmp/910d`, temporary HOME, 1600×1000, English; scripted AGY; test-signed catalog served with an RSA certificate; `DOCKER_HOST` set to a socket that does not exist; scripted agent patched to report its MCP step (`scripted-agent-step.diff.txt`) |

The clone stayed at `f5d73616c7`. The branch head moved to `7d5eb835b2` during the round (ticket documents only). Last source or test commit: `e57f6d014c`.

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-005; AC-001, AC-005 (either writing) | real engine, agent tool calls | `vitest run tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts -t MKC` with `RUN_COMPUTER_ENGINE_LIVE_E2E=1` and `COMPUTER_ENGINE_LIVE_E2E_PACKAGE`; case MKC-01 | ENV-1 | Pass | `API-01-04-real-engine/MKC-01.json`, `run2-excerpt.log` | `"name": "Marketing computer"`, `"temporary": false`, `"signedInBefore": true`, `"signInToStopMs": 1410`, `"userSees": "stopped"` | listed `Tax 2025` was asked as `tax-2025` |
| API-02 | UC-002, UC-006; AC-001, AC-002 | real engine | case MKC-02 | ENV-1 | **Fail** | `API-01-04-real-engine/MKC-02.json`, `run2-excerpt.log` | `"stillSignedIn": false`; `signed in after a stop right after the sign-in: expected false to be true` | everything else passed: files kept, stop by ID, already stopped succeeds (by ID and name), the next command starts it |
| API-03 | UC-003, UC-011; AC-003 | real engine | case MKC-03 | ENV-1 | Pass | `API-01-04-real-engine/MKC-03.json` | `"code": "COMPUTER_IN_USE"`, the command ends `"exitCode": 0`; the user's Stop during a command cuts it (`137`) | |
| API-04 | UC-006; AC-001 after restart | process lifecycle, real engine | case MKC-04: SIGTERM, start, a new run uses it by name; then an edit that rebuilds the container | ENV-1 | **Fail** | `API-01-04-real-engine/MKC-04.json`, `run2-excerpt.log` | `"stillSignedIn": false`; `signed in after the restart: expected false to be true` | listed stopped, files kept, `"processesAfterQuit": []`, `"hostDockerCalls": []`. The rebuild drops `/root` files (FU-910-09) |
| API-05 | group pick | server E2E | `vitest run` of the 143 server E2E files of the picked groups | ENV-2 | Pass | `API-05-server-e2e-groups.log` | `38 passed` files and `163` tests; `105` files (`563` tests) skipped by their live gates; 0 failed | |
| API-06 | UC-009 | real Docker of a test engine | `vitest run tests/e2e/computers/plain-computer-live.e2e.test.ts` with `RUN_COMPUTER_LIVE_E2E=1` | ENV-3 | Pass | `API-06-plain-computer-live.log` | `Tests  4 passed (4)` | first run 3/4: PLC-01 expected the old create result without `name`; updated |
| API-07 | UC-007 | browser | `node autobyteus-web/tests/e2e/computers/computers-panel-probe.mjs`, its Docker being the test engine's | ENV-3 | Pass | `API-07-computers-panel/evidence.json`, three PNGs | `"result": "Pass"` | CP-01 to CP-06 |
| API-08 | conversation-view | browser | `interrupt-result-presentation`, `notice-row-presentation`, `response-blocks`, `standalone-messages`, `system-instruction-activity` probes | ENV-4 | **Fail** (red without this ticket's web changes too) | `API-08-10-web-probes/head-run.log`, `base-comparison.log`, `*.json` | `response-blocks probe: 5 passed, 0 failed`; `standalone-messages probe: Pass`; the other three fail the same with the six web source files of this ticket put back to `2adb47d78c` | FU-910-10; not caused by this ticket |
| API-09 | web-shell | browser | `web-shell/display-size-text-probe.mjs` after `build:mobile-web` | ENV-4 | Pass | `API-08-10-web-probes/head-run.log` | `{"result":"Pass","failures":[]` | |
| API-10 | settings, mcp-and-tool-lists | browser | `turn-failure-desktop-probe.mjs --settings=all`; `delegated-launch-defaults-probe.mjs --cases AFS-001,AFS-002,AFS-003,AFS-729,SSR-001,SSR-002,SSR-003,SSR-004,TLU-001` | ENV-4 | Pass | `API-08-10-web-probes/head-run.log`, `base-comparison.log` | delegated cases all `Pass`; `SW-dirty: Pass` on the rerun | in the first full run only `SW-dirty` timed out on one click; it passed alone on the base web sources and again on the branch's |
| API-11 | UC-002, UC-007; AC-008 | desktop app, real engine | Computers tab open on a run; the agent creates "Marketing computer", then `stop_computer`; nothing in the tab is clicked. Then the computer is started again, the tile disconnected, and `stop_computer` sent just after the tab's periodic list request. Then Settings. (`API-11-desktop/journey-probe.ts.txt`) | ENV-5 | Pass | `API-11-desktop/API-11-steps.json`, `API-11-3-tab-stopped.png`, `API-11-5-tab-stopped-disconnected.png`, `API-11-6-settings.png` | `"tile": "Marketing computer Stopped Stopped Start"` both times, `"stoppedShownMsAfterAnswer": 2`; disconnected: `"lastListRequestMsBeforeSend": 501`, `"listRequestMsAfterSend": [1574]`; Settings shows `Marketing computer`, `Stopped`, no Temporary tag | with the screen disconnected the next periodic request was about 9.5 s away, so the one at 1.57 s is the refresh on the settled call |
| API-12 | gates | repository | server `typecheck`; `pnpm check:test-catalog`; `git diff --check` | ENV-2 | Pass | `API-12-gates.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` | |
| API-13 | UC-005, UC-006; AC-001 | real engine: node tool calls, user's Stop, container level | temporary probes (sources beside the results): stop right after a sign-in by the agent and by the user; the same after 45 s; in the container: `docker stop -t 10` with and without closing Chromium first | ENV-1, ENV-3 | **Fail** (reproduces API-02) | `API-13-signin-across-stops/` | node level: lost after an immediate stop 2/2 (agent) and 2/2 (user), kept after 45 s; container: plain stop lost 3/3, `apparmor=unconfined` lost 3/3, DevTools `Browser.close` first kept 3/3 | diagnostic; see Failure Analysis |
| R-01 | AC-001 to AC-013 | unit, integration, web nuxt, typechecks, guards | Reused: `IMP-01`, `IMP-02`, `IMP-03`+`IMP-05`, `IMP-06`, `IMP-08`, `IMP-09`, `IMP-10`, `IMP-12`, `IMP-16`, `IMP-17`, `IMP-18` | — | Pass, apart from the recorded base failures | the implementation's rows | — | no source or test file they cover changed after `e57f6d014c`; code review changed none. Base failures stay as recorded: NAS-86 alone in `IMP-17`, `IMP-11` (FU-910-07), `IMP-18` (FU-910-08) |

## Failure Analysis: the lost sign-in

- **Expected (AC-001):** an agent signs in, stops the computer, and another run finds it still signed in, also after a node restart.
- **Observed:** files are there; the sign-in is gone. It is gone after `stop_computer` and after the user's own Stop when the stop follows the sign-in within seconds. It is kept when the stop comes 45 s later. The existing kept-computer case of this suite waits 35 s after a sign-in before it stops ("Chromium writes its cookies to disk about 30 s after they change"), so it never met this.
- **Why:** Chromium writes its cookies to disk only about every 30 s, so it must be shut down cleanly. A stop does not do that:
  - `supervisord` cannot signal Chromium in the engine VM: `PermissionError: [Errno 13]`, AppArmor `DENIED operation="signal"` against `chromium//&docker-default` (`why-chromium-cannot-be-signalled.log`).
  - That is not the whole cause: with AppArmor off for the container, the sign-in was still lost 3/3. I did not check whether Chromium received the signal there.
  - Closing the browser over DevTools (`Browser.close`) before `docker stop` kept it 3/3.
- **Scope:** the stop command, the image and the container settings are unchanged against the base, so the user's Stop most likely lost fresh sign-ins before this ticket (inferred; not run on the base). This ticket makes it matter: an agent is told that `stop_computer` keeps logins and calls it right after signing in.
- **What the product tells people:** this ticket's new texts promise it: `stop_computer` says "its files, logins and settings are kept", `create_computer` "with its files and logins kept when it stops", and the app's empty Computers text "it stays, with its logins" (design spec, Texts).
- **Ticket scope:** this ticket. AC-001 is critical and names "still signed in". The image and the extension are outside the Scope Guardrail; a clean browser shutdown before the stop is possible in the node's own stop path, which the user's Stop, the idle stop and the agent's stop share.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-02, API-04, API-13 | **Not Proven** — fails on the real engine: same file yes, still signed in no (also after restart) | — |
| AC-002 | Yes | API-02, R-01 | Proven | — |
| AC-003 | Yes | API-03, R-01 (IMP-06: held-step tests) | Proven | — |
| AC-004 | No | R-01 (IMP-03, IMP-06), API-05 | Proven | — |
| AC-005 | No | R-01 (IMP-06), API-01 (either writing, real mount) | Proven | — |
| AC-006 | No | R-01 (IMP-06) | Proven | — |
| AC-007 | No | R-01 (IMP-06, IMP-08) | Proven | — |
| AC-008 | No | R-01 (IMP-08, IMP-13), API-07, API-11 | Proven (Chinese rendering by IMP-13 with stubbed data; real data looked at in English) | — |
| AC-009 | No | R-01 (IMP-06), API-06 | Proven | — |
| AC-010 | No | R-01 (IMP-05) | Proven | — |
| AC-011 | No | R-01 (IMP-17) | Proven (red for NAS-86 alone, as approved) | — |
| AC-012 | No | R-01 (IMP-16) | Proven | — |
| AC-013 | No | R-01 (IMP-08, IMP-13, IMP-18) | Proven (the one `settings` red file is on the base, FU-910-08) | — |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 50% | API-01 to API-04, R-01 | critical AC-001 fails | a fix, then API-02 and API-04 again |
| Changed-boundary execution directness | 75% | 95% | API-01 to API-04, API-06, API-11 | only Linux-arm64 engine images | — |
| Cross-boundary integration realism and mock gap | 65% | 90% | real engine, node, desktop app | the agent is scripted: whether a real model picks the right tool from the texts is not observed (REQ-008) | one real-model run |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | ENV-1, ENV-5 | macOS arm64 only; test-signed catalog; a local login page stands in for a real site | — |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 90% | API-03, API-04, API-13, R-01 | interrupted starts are proven with held steps, not on the real engine | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-07 to API-11 | the Chinese texts were seen with stubbed data only (IMP-13) | — |
| Durable regression coverage quality and relevance | 70% | 90% | MKC-01 to MKC-04 | a live suite behind a gate; it does not run on every change | — |

- Overall post-repository confidence: 71%
- Overall final confidence: 86%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `No` (AC-001)
- Any final applicable category below `90%`: `Yes` — requirement and acceptance-criteria proof (50%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the lost sign-in; no real-model run

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Lifecycle` (real engine, node restart) and `Project Desktop Validation`
- Gap it addresses: the repository evidence runs on a fake Docker and stubbed web data; AC-001, AC-002 and the tab after a real stop cross boundaries it does not reach.
- Browser validation: run (API-07 to API-10) as the code review asked; kept computers show only in the desktop app, so the journey of API-11 needed the desktop.

## Desktop Application Validation

- Approach executed: an isolated instance of the app built from the clone, driven over CDP, with a real engine installed from a test-signed catalog. Deviations: RSA certificate for the test catalog; the patched scripted agent; `DOCKER_HOST` in the test node's settings, because the app's server takes the login shell's `PATH` and the `docker` blocker no longer comes first. The first start of every launch (before the settings file exists) and the whole first launch ran with the host's `docker` first on the server's `PATH`. A new data folder holds no records for the two Docker migrations to act on (they skip without calling Docker), and the one app log I searched (first launch) shows no Docker call.
- Web-equivalent and shell-specific cases: API-07 (panel, stubbed node); API-11 (desktop app, real node and engine).
- Effect on any already-running desktop application: `None` — separate instance, data root and HOME; no keychain dialog appeared (checked by the journey).
- Behavior not directly proven: a real model agent in the desktop app. The `stop_computer` card shows no computer name (the `create_computer` card does); no criterion asks for it.

## Persisted-Data Transition Checks

- Approved persisted-data decision: the records format is unchanged; only the limit of computers that stay rises from 4 to 8. No migration.
- Representative existing data used: none beyond records the run itself wrote, read again after a node restart (API-04).
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none found.

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Removal Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` (second suite MKC-01 to MKC-04; `loginSite` shared with the first suite) | Added | API-01 to API-04 | — |
| `autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts` (`newRun()`) | Updated | API-02 | — |
| `autobyteus-server-ts/tests/e2e/computers/plain-computer-live.e2e.test.ts` (PLC-01 expects `name: null`) | Updated | API-06 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (this result is a `Fail`)
- MKC-02 and MKC-04 assert the sign-in with a soft assertion, so the rest of each case still runs. They fail until the product keeps it.
- The older SKL-01 to SKL-12 of the same file were not rerun; the ticket changes nothing they cover, and they need older pinned downloads and two node images.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model agent | scripted AGY fixture (`CALL_TOOL:`) | deterministic; no model call needed to prove the tools | the model's own choice of tool is not observed |
| Extension catalog | test-signed catalog on loopback | the released catalog is not under test | none for this change |
| Website with a login | loopback page setting a session cookie with `Max-Age` | no third-party account | real sites may differ; the flush interval is Chromium's |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test nodes and their engine VMs (API-01 to API-04, API-13) | Yes | each suite stops and deletes its machine by its exact folder | `"machineProcesses": []` (`MKC-cleanup.json`) |
| Test engine (`/private/tmp/910s`) | Yes | `test-engine-host.mjs --remove` | removed |
| Probe test files and the patched scripted agent in the clone | Yes | never in the worktree; removed with the clone | removed |
| Isolated desktop instances, `/private/tmp/910d`, their temporary HOMEs | Yes | stopped, engine VM deleted, folders removed by the journey | `"dataRootLeft": false`, `"processesLeft": 0` |
| Clone `/private/tmp/910e`, scratch `/private/tmp/910e-mine`, the app logs of my six instance starts | Yes | deleted by exact name | gone; no process left running from them |
| `/private/tmp/910-*` of the implementation engineer; untracked `dist/` folders in the worktree | No | left as they were | — |

## Preliminary Classification

**`Design Impact`.** The design relies on a stop keeping logins (REQ-001, "keeping everything a user's Stop keeps"), and the stop it reuses does not keep a fresh one: nothing shuts Chromium down cleanly. Recommended owner: `solution_designer`, after the failure-origin review confirms the origin.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: `AC-001`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact`; `solution_designer`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (focused failure-origin review)
- Notes: the known base failures were not investigated again. Follow-ups added this round: FU-910-09 (a command's `$HOME` is not kept on a rebuild) and FU-910-10 (three web probes red without this ticket's web changes; urgent, already sent to the Solution Designer).
