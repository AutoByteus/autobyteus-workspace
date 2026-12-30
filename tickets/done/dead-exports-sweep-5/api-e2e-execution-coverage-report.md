# API/E2E Execution Coverage Report · autobyteus-159 (Round 36) `dead-exports-sweep-5`

## Round

- Coverage investigation (the plan; it lists the upstream documents): [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1; implementation review passed (CRR-001, IR-001)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`. `origin/personal` `6d2bf0d5a1` changes nothing in `autobyteus-server-ts` and is not merged
- Deviations from the investigation's plan, and why: none. API-07 gained one step before it ran (a skill edit during a running turn): only that path sets the removed metadata key
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5/tickets/in-progress/dead-exports-sweep-5/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk` for routing; implementation review was also done, under the user's standing rule
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `272d0f9ca7`; base control `f32d3d37a1` | Linux aarch64 (Docker) | Node v22.23.5; built server, head `dist` and base `src` compiled into a copy of `dist`, bind-mounted in a private mount namespace | `env -i`, scratch `HOME` and `TMPDIR`, uid 0; each server has its own new data folder |
| ENV-2 | `272d0f9ca7` | Linux aarch64 (Docker) | Node v22.23.5; vitest on the sources | `env -i`, scratch `HOME` and `TMPDIR`, uid 0 |

## Cases

"Head and base" means the same probe ran on both builds and the outputs were compared line by line.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-003, REQ-004 | gates, typechecks, cycles | IMP-02, IMP-07, IMP-09, IMP-19, IMP-22 | — | Pass | — | — | Reused: no source change after `376637b09b`; web tests import none of the changed server helpers |
| REU-02 | AC-001 | flags, unused names, scans | IMP-03, IMP-04, IMP-05, IMP-20, IMP-21 | — | Pass | — | — | Reused: same files |
| REU-03 | AC-002 | emitted JavaScript | IMP-06 | — | Pass | — | — | Reused: same source. API-01 confirms the file list |
| REU-04 | REQ-002, AC-003 | server suites, harnesses, `others` | IMP-10 to IMP-16, IMP-18, IMP-23 to IMP-26 | — | Pass | — | — | Reused: no source change after; the edited suites were rerun by IMP-18 |
| REU-05 | AC-005 | live import through the service | IMP-17 | — | Pass | — | — | Reused: same source. API-04 repeats it through the built server |
| API-01 | AC-002 | built `dist`, head and base | build both, list the `.js` files that differ | ENV-1 | Pass | `API-01-emitted-js.log` | `emitted .js files that differ (22)`; all among the 24 touched sources; removed name: head 0, base 2 | The other 2 touched files are type-only |
| API-02 | AC-004, REQ-003 | unit, integration and e2e suites under faults | unfaulted baseline, then `python3 API-02-mutants-M.py` and `-N.py` | ENV-2 | Pass | `API-02-faults-baseline.log`, `-M.log`, `-N.log`, `API-02-mutants-M.py`, `-N.py` | `20 passed`, `254 passed \| 2 skipped`; 16 `CAUGHT` for M01–M16; `CAUGHT head N01`–`N03` | Rerun on the committed head because suites that catch 8 faults were edited after SD-05. Failing test names equal SD-05's. Sources restored |
| API-03 | UC-002 · AC-002 | built server, GraphQL, data folder; GitHub stubbed; head and base | `./run-probe.sh probe.mjs github`: import, check, edit installed files, check, update, update adding a taken skill name, broken download, non-package revision, check, remove, import a non-package, import a clashing package | ENV-1 | Pass | `API-03-github-journey.log`, `API-03-package-probe.mjs`, `API-03-gh-stub.mjs`, `API-03-run-probe.sh` | `differing lines after line 1=0`; `SKILL_NAME_CONFLICT`; `archive extraction failed with exit code 2` | Every data-folder file, 26 GitHub requests, no warnings in the server log |
| API-04 | UC-002 · AC-005 | built server, real public GitHub; head and base | `./run-probe.sh probe.mjs live`: import `AutoByteus/autobyteus-agents`, check, remove | ENV-1 | Pass | `API-04-live-import.log` | `differing lines after line 1=0`; `801` files, content hash `cc73a2afa755cfec` | Revision `fd0a42d53e`, 12 agents, 17 teams |
| API-05 | UC-002, UC-005 | built server, two local packages; head and base | `./run-probe.sh probe.mjs folders` | ENV-1 | Pass | `API-05-local-folders.log` | `differing lines after line 1=0`; `Shared from One`, then `Shared from Two` after removing the first | `_` folders hidden; a renamed template is listed |
| API-06 | UC-003 · AC-002 | built server, GraphQL, folder watcher; head and base | `./run-probe.sh defs-probe.mjs passthrough broken leftovers`; `leftovers` three times | ENV-1 | Pass | `API-06-definition-saves.log`, `API-06-defs-probe.mjs` | `14 held, 0 not`, `118 held, 0 not`, `30 held, 0 not` on each side | The only differences are watcher milliseconds and timing-dependent counts that vary on both sides. One of them is FU-008 |
| API-07 | UC-004 · AC-002 | built server, native run, watcher, run folder; head and base | `./run-probe.sh notice-probe.mjs native`: first turn, idle edit, quiet turn, burst of edits, identical save, edit during a turn, stop, edit, continue, quiet turn | ENV-1 | Pass | `API-07-skill-notices.log`, `API-07-head-output.log`, `API-07-notice-probe.mjs` | `differing 0`; notices the model has read `0,1,1,2,2,3,3,4,4`; base line 1 `"setsRemovedMetadataKey":true` | Requests, live frames, stored traces, seen versions and history are identical. The removed key appears in neither output |
| API-08 | UC-002 · AC-002 | built installer module, platform `win32` and `linux`; head and base | `./run-probe.sh tar-probe.mjs tar`: 5 `tar.exe`/`tar` setups × 4 operations × 2 platforms | ENV-1 | Pass | `API-08-extraction-commands.log`, `API-08-tar-probe.mjs`, `API-08-repeat-and-one-crash.log` | `differing lines after line 1=0`; `tar.exe fails` calls only `tar.exe`; `identical=25` | Not a Windows run. One base-side probe crash, see below |
| API-09 | all | repository gates over my commits | `bash scripts/check_secrets.sh origin/personal..HEAD`; `python3 scripts/check_repository_artifact_hygiene.py`; `python3 scripts/check_licensing.py`; `node scripts/test-catalog/check.mjs` | ENV-2 | Pass | `API-09-gates.log` | `secret gate: PASS`; `3783 test files in 80 groups, 762 folder lines; OK` | Run over my commit `6349696316` |

One-off in API-08: on one side-by-side run the base-side probe crashed with `ENOENT` while reading an install folder that `existsSync` had just reported. It did not recur in 34 further base runs or in any head run. The folder is on the host-shared mount; the cause is not established. Head is the code under test.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-02 | Proven | — |
| AC-002 | Yes | REU-03, API-01, API-03, API-05, API-06, API-07, API-08 | Proven | — |
| AC-003 | Yes | REU-01, REU-04 | Proven | — |
| AC-004 | Yes | API-02 | Proven | — |
| AC-005 | Yes | REU-05, API-04 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 93 | 98 | all | AC-001 rests on the listed tools and scans | nothing material |
| Changed-boundary execution directness | 90 | 96 | API-03 to API-08 | the Windows branch runs with a spoofed platform name | a Windows machine |
| Cross-boundary integration realism and mock gap | 85 | 95 | API-03, API-04, API-07, REU-04 | updates use a stand-in GitHub; notices use a stand-in model, and other runtimes rest on the scripted AGY suites | live providers |
| Environment, configuration, identity, and fixture fidelity | 92 | 95 | API-01 to API-08 | Linux only; uid 0 (read-only cases ran as non-root in IMP-23, IMP-25) | Windows, macOS |
| Failure, edge-case, lifecycle, and recovery evidence | 95 | 97 | API-02, API-03, API-06 to API-08 | the delayed retry of a missing run folder rests on suites and faults N01–N03 | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no web file, GraphQL document or schema changes; GraphQL answers and live frames are identical (API-03, API-05 to API-07) | — | — |
| Durable regression coverage quality and relevance | 95 | 95 | API-02 | behaviour nothing checked before is still unchecked (FU-005) | FU-005 |

- Overall post-repository confidence: 92%
- Overall final confidence: 96%
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no real Windows or macOS extraction; live-provider and private-repository suites not run

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API` and `Lifecycle` on the built server
- Confidence gap or residual risk it addresses, and the expected gain: the suites do not compare the shipped composition with the base; running both builds does
- Browser validation needed, and why or why not: no; nothing the browser receives changes
- If `Not Required`: `N/A`
- If `Blocked`: `N/A`

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: the data folder and run folder each build wrote, compared head against base
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-03, API-05, API-06, API-07
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none material

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| None | — | — | — |

- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| GitHub, for updates and failures (API-03) | `fetch` preload answering GitHub's three hosts with real `.tar.gz` files | the test must move the branch and break a download | GitHub's own answers; API-04 covers import and check for real |
| Model (API-07) | stand-in for LM Studio's API that answers `OK` | what the model receives is the measure | no model behaviour is claimed |
| Windows and its `tar.exe` (API-08) | `process.platform` set to `win32`; scripted programs on `PATH` | no Windows machine | command choice and order only |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe servers and their data folders under `autobyteus-server-ts/tests/.tmp/api159-*` | Yes | servers stopped by each probe; folders the defs probe left were removed afterwards | removed; no process left |
| Base control `autobyteus-server-ts/tests/.tmp/api159-base` | Yes | removed | removed |
| Scratch folder `/var/tmp/api159` | Yes | removed; reusable probes kept in my own memory folder | removed |
| Head `dist` rebuilt in the worktree | Yes | left, as the implementer left it (untracked) | not committed |
| Fault injections in sources | Yes | restored by the fault scripts | `git status` clean |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: follow-up added: FU-008 (not urgent).
