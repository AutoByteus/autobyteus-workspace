# API/E2E Execution Coverage Report: autobyteus-910 (agents keep computers)

**Result: Pass.** On the real Computer Engine, a sign-in made just before a stop is now kept: after the agent's stop, the user's Stop, Restart and a node restart, on a plain computer and on one With AutoByteus. Confidence 93%.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; code review pass `CRR-003` on `IR-002` (DS-006: a stop closes the browser first)
- Prior round reviewed: 1 (`API-REV-001`, `Fail`: the sign-in was lost)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - `API-14` was also run with the browser closing switched off in the scratch build, to see that the new case fails without the fix.
  - `API-16` added: a computer With AutoByteus had not had the fix run on it through the node.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers/tickets/in-progress/autobyteus-910-agent-kept-computers/evidence` (round 2 names end in `r2`; the others are round 1's)
- Requirements basis: SR-013 (DS-006, DEC-017); design review ARCH-REV-006 and ARCH-REV-003

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `00a53463a9` (last source commit `e5dec70f34`) plus this round's test change | macOS arm64 | Node 22.23.1; real Computer Engine (`computer-engine` at `16d283b`: Lima, Ubuntu 26.04 VM, Docker 29.10.2); plain image `autobyteus/chrome-vnc@sha256:665ba198…`; for API-16 also the published `autobyteus/autobyteus-server:1.5.20-beta.9` | clone `/private/tmp/910e`, server built there; test-owned node, data root, HOME and VM; agents are the scripted AGY fixture |
| ENV-2 | same | macOS arm64 | Node 22.23.1, vitest | `env -i`, temporary HOME, host `docker` blocked, no live gates |
| ENV-3 to ENV-5 | `f5d73616c7` plus round 1's test changes | macOS arm64 | round 1: test engine, Google Chrome, packaged desktop app | reused; see Cases |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-005; AC-001, AC-005 | real engine, agent tool calls | `vitest run tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts -t MKC` with `RUN_COMPUTER_ENGINE_LIVE_E2E=1`, `COMPUTER_ENGINE_LIVE_E2E_PACKAGE`; case MKC-01 | ENV-1 | Pass | `API-01-04-14-15-real-engine-r2/MKC-01.json`, `run-excerpt.log` | `"signedInBefore": true`, `"stopMs": 806`, `"userSees": "stopped"` | |
| API-02 | UC-002, UC-006; AC-001, AC-002 | real engine | case MKC-02 | ENV-1 | Pass (failed in round 1) | `…/MKC-02.json` | `"stillSignedIn": true` | files kept, stop by ID, already stopped succeeds, the next command starts it |
| API-03 | UC-003, UC-011; AC-003 | real engine | case MKC-03 | ENV-1 | Pass | `…/MKC-03.json` | `"code": "COMPUTER_IN_USE"`, the command ends `"exitCode": 0`; the user's Stop during a command cuts it (`137`) | |
| API-04 | UC-006; AC-001 after restart | process lifecycle, real engine | case MKC-04: SIGTERM, start, a new run uses it by name; then an edit that rebuilds the container | ENV-1 | Pass (failed in round 1) | `…/MKC-04.json` | `"stillSignedIn": true`, `"signedIn": true` after the rebuild, `"processesAfterQuit": []`, `"hostDockerCalls": []` | a rebuild still drops `/root` files (FU-910-09) |
| API-05 | group pick | server E2E | `vitest run` of the 11 server E2E files of the `computers` group | ENV-2 | Pass | `API-05-computers-server-e2e-r2.log` | `10 passed \| 78 skipped`; the 10 live files skip by their gates | round 1's run of the other groups (143 files) stands: the change is in `computers` only |
| API-06 | UC-009 | real Docker of a test engine | round 1 | ENV-3 | Pass (reused) | `API-06-plain-computer-live.log` | `Tests  4 passed (4)` | a temporary computer never reaches the changed stop |
| API-07 | UC-007 | browser | round 1 | ENV-3 | Pass (reused) | `API-07-computers-panel/` | `"result": "Pass"` | no web behavior changed (one comment) |
| API-08 | conversation-view | browser | round 1 | ENV-4 | Fail, not this ticket (reused) | `API-08-10-web-probes/` | three probes fail the same without this ticket's web changes | FU-910-10 |
| API-09 | web-shell | browser | round 1 | ENV-4 | Pass (reused) | `API-08-10-web-probes/head-run.log` | `{"result":"Pass"` | |
| API-10 | settings, mcp-and-tool-lists | browser | round 1 | ENV-4 | Pass (reused) | `API-08-10-web-probes/` | delegated cases all `Pass` | |
| API-11 | UC-002, UC-007; AC-008 | desktop app, real engine | round 1 | ENV-5 | Pass (reused) | `API-11-desktop/` | tile `Stopped` after the agent's stop, nothing clicked | |
| API-12 | gates | repository | server `typecheck`; `pnpm check:test-catalog`; `git diff --check`, on the final test file | ENV-2 | Pass | `API-12-gates-r2.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline …)` | |
| API-13 | diagnostic | real engine | round 1; not rerun | ENV-1 | — | `API-13-signin-across-stops/` | what lost the sign-in | its question is answered by API-02, 04, 14, 16 |
| API-14 | UC-006, UC-011; AC-001, DEC-017 | real engine, user's routes | case MKC-05: a new sign-in, at once the user's Stop; another, at once the user's Restart | ENV-1 | Pass | `API-01-04-14-15-real-engine-r2/MKC-05.json` | `"signInToStopMs": 202`, `"keptAfterStop": true`, `"signInToRestartMs": 0`, `"keptAfterRestart": true`, `"notClosedWarnings": 0` | **Without the fix it fails:** `API-14-red-without-fix-r2/` shows `false` for both |
| API-15 | DS-006; DEC-017 | real engine | case MKC-06: the computer's browser is frozen from the test VM, then `stop_computer` | ENV-1 | Pass | `…/MKC-06.json`, `run-excerpt.log` | `"stopMs": 12120`, `"state": "stopped"`, warning `The browser did not answer within 10 s.`, then `"browser up"` | |
| API-16 | UC-006, UC-011; AC-001, DEC-017 | real engine, computer With AutoByteus | case MKC-07 (`COMPUTER_ENGINE_LIVE_E2E_RELEASE_IMAGE`): the user creates it; sign-in, at once the user's Stop; sign-in, at once `stop_computer` | ENV-1 | Pass | `API-16-with-autobyteus-r2/` | `"userStop"` and `"agentStop"`: `"signInToStopMs": 0`, `"kept": true`; `"notClosedWarnings": 0` | not run with the fix switched off |
| R-01 | AC-001 to AC-013 | unit, integration, web nuxt, typechecks, guards | Reused: `IMP-01` to `IMP-22`; `IMP-19` to `IMP-22` ran at `e5dec70f34` | — | Pass, apart from the recorded base failures | the implementation's rows | `IMP-19`: `284 passed (284)` | base failures as recorded: NAS-86 (FU-910-06), FU-910-07, FU-910-08, and the build-only one (FU-910-12) |

API-01 to API-05, 14 and 15 ran before API-16's case was added to the file. That addition gives two helpers a parameter with the old value as default, and nothing else in those cases changed; MKC-01 ran again with the final file and passed.

## Observations (asked for by code review; nothing is asserted on them)

- **How long a stop takes now:** about 1 to 2 s. One sample each:

  | | agent's `stop_computer` | user's Stop |
  | --- | --- | --- |
  | With the fix, plain | 0.8 s | 1.5 s |
  | With the fix, With AutoByteus | 0.8 s | 1.5 s |
  | Same day, closing switched off, plain | 2.6 s | 1.4 s |
  | Round 1, before the fix | 1.4 s | — |

  Closing adds no time that can be seen. I did not time the closing step alone. A frozen browser makes a stop take 12 s.
- **Open tabs:** they do **not** come back after a stop and start. Before: the two test pages and a new tab; after: only the new tab (`MKC-05.json`, `pages`).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-02, API-04, API-14, API-16 | Proven | — |
| AC-002 | Yes | API-02, R-01 | Proven | — |
| AC-003 | Yes | API-03, R-01 | Proven | — |
| AC-004 | No | R-01, API-05 | Proven | — |
| AC-005 | No | R-01, API-01 | Proven | — |
| AC-006 | No | R-01 | Proven | — |
| AC-007 | No | R-01 | Proven | — |
| AC-008 | No | R-01, API-07, API-11 | Proven (Chinese rendering by IMP-13 with stubbed data) | — |
| AC-009 | No | R-01, API-06 | Proven | — |
| AC-010 | No | R-01 | Proven | — |
| AC-011 | No | R-01 | Proven (red for NAS-86 alone, as approved) | — |
| AC-012 | No | R-01 | Proven | — |
| AC-013 | No | R-01 | Proven (the one `settings` red file is on the base, FU-910-08) | — |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | API-01 to API-04, API-14, API-16, R-01 | With AutoByteus: Restart and node restart not run; the idle stop not run (after 30 idle minutes a login is long written) | — |
| Changed-boundary execution directness | 75% | 95% | API-02, API-04, API-14 to API-16 on a real engine and browser, both images | arm64 images only | — |
| Cross-boundary integration realism and mock gap | 65% | 90% | real engine, node, desktop app | the agent is scripted: whether a real model picks the right tool from the texts is not observed (REQ-008) | one real-model run |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | ENV-1, ENV-5 | Mac with Apple silicon only; a local login page stands in for a real site | a Linux x64 host |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 90% | API-03, API-04, API-15, R-01 | a stop during a start is proven with held steps, not on the real engine | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | API-07 to API-11 (reused), API-14 | the Chinese texts were seen with stubbed data only | — |
| Durable regression coverage quality and relevance | 75% | 95% | MKC-01 to MKC-07; MKC-05 seen to fail without the fix | a live suite behind a gate; it does not run on every change | — |

- Overall post-repository confidence: 74%
- Overall final confidence: 93%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`. The one gap in changed behavior that I could close here, the fix on a computer With AutoByteus, is closed (API-16). What is left needs another kind of machine or a real model, or is outside this round's change.
- Confidence-limiting residual risks: no real-model run; Apple silicon Mac only; stop during a start not on the real engine

Not covered by design: a login made in the last half minute before AutoByteus quits, Restart now, or the engine's Off or Update is still lost (FU-910-11, DEC-017). Not run, as not this ticket's.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Lifecycle` (real engine, node restart); round 1's browser and desktop runs reused
- Gap it addresses: unit tests use a fake Docker; whether Chromium's cookies survive a stop can only be seen on a real container.

## Desktop Application Validation

Round 1's journey (API-11) is reused: the change is in the node's stop path, and no web behavior changed. No desktop app was launched this round.

## Persisted-Data Transition Checks

- Approved persisted-data decision: the records format is unchanged; only the limit of computers that stay rises from 4 to 8. No migration.
- Representative existing data used: records the run itself wrote, read again after a node restart (API-04).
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
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` | Round 2: MKC-05, MKC-06, MKC-07; one cookie per named sign-in in the test site; `openAs`/`signedIn` take a computer name; optional `COMPUTER_ENGINE_LIVE_E2E_RELEASE_IMAGE`; MKC-01's timing field is now the stop's own time. Round 1: the MKC suite | API-01 to API-04, 14 to 16 | — |
| `autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts` (`newRun()`) | Round 1 | API-02 | — |
| `autobyteus-server-ts/tests/e2e/computers/plain-computer-live.e2e.test.ts` (PLC-01 expects `name: null`) | Round 1 | API-06 | — |

- Added or updated paths attached for proportional test-code review: all three (round 1 ended in `Fail`, so none has had it yet).
- SKL-06 keeps its 35 s wait, though code review suggested removing it: the SKL suite cannot run here (older pinned downloads and two node images built with Docker), and MKC-05 covers the same user's Stop right after a sign-in. SKL-01 to SKL-12 were not rerun.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model agent | scripted AGY fixture (`CALL_TOOL:`) | deterministic; no model call needed to prove the tools | the model's own choice of tool is not observed |
| Extension catalog | test-signed catalog on loopback | the released catalog is not under test | none for this change |
| Website with a login | loopback page setting a cookie with `Max-Age` | no third-party account | real sites may differ; the writing interval is Chromium's |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test nodes and their engine VMs (three runs) | Yes | each suite stops and deletes its machine by its exact folder | `"machineProcesses": []`, `"hostDockerCalls": 0` in each `MKC-cleanup.json` |
| One-line change of the scratch build (API-14 without the fix) | Yes | the file restored from its copy | restored |
| Clone `/private/tmp/910e`, scratch `/private/tmp/910e-mine` | Yes | deleted by exact name after the evidence was copied | gone; no process left running from them |
| `/private/tmp/910-*` of the implementation engineer; untracked `dist/` folders in the worktree | No | left as they were | — |

Ryan's AutoByteus, his computer "Reseach", his VM and his Docker were not touched. No release.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: none
- Evidence decisions requested: `None`
- Parts only the user can check: none
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: round 1's two failures (API-02, API-04) are resolved. No new follow-up. The known base failures were not investigated again.
