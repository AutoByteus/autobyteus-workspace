# API/E2E Execution Coverage Report: evaluation instances in a light sandbox (autobyteus-1050)

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer`, `CRR-004` Pass
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` was one documentation commit ahead, with no common file
- Deviations from the investigation's plan, and why:
  - API-23 runs on this Mac with the environment Finder gives an app, not in a macOS VM: `DEC-007` names this Mac with
    real agents, `AC-001` accepts the built app, and what an installed app's start differs in is the environment.
  - API-18's expected result was corrected: `AC-008` and `REQ-007` speak of folders, not of programs.
  - API-30 to API-32 (reused implementation checks) were written into the plan at the end.
- Evidence folder:
  `evidence/` in this ticket folder (the handoff message gives the absolute path)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

The product source is the same in all of them (`86f04f640e`; last source change `e84ecc8df1`).

| Env ID | Commit Tested | Platform / OS | Runtime Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `9ad736e4f9` | macOS 26.7.5 arm64, this Mac | built from source, Node 22.23.1 | `env -i` with a disposable `HOME` |
| ENV-2 | `456f4480d5` (= `9ad736e4f9` plus a throwaway workflow and probe case) | GitHub runners `macos-15` (15.8.3, arm64) and `ubuntu-24.04` (x64) | built from source | stand-in model, no key |
| ENV-3 | `86f04f640e` | GitHub release workflow, all platforms | build-only run `53000262168` | nothing signed for Linux, nothing published |
| ENV-4 | `86f04f640e` | macOS 26.7 arm64, this Mac | signed app of ENV-3 as isolated instances | own data roots; signed-in Claude, Codex, Grok, Antigravity |
| ENV-5 | `86f04f640e` | Docker Desktop linux/arm64, Ubuntu 24.04.5 | released server image with this branch's server package | launcher rights; OpenAI key from the test vault |
| ENV-6 | `86f04f640e` | Lima VM, Ubuntu 24.04.5 arm64 | linux-arm64 AppImage of ENV-3 | userns restriction as shipped; installer's AppArmor profile text; vault key |
| ENV-7 | `86f04f640e` | `windows-2025` runner, WSL2 Ubuntu 24.04.5 | Windows installer of ENV-3 | stand-in model, no key |

## Cases

The scripts that drove and watched the journeys (`drive.mjs`, `watch.mjs`, the kill scripts) were temporary and are
removed. Each evidence file holds what was recorded.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | fresh start, `REQ-004` | release build on real runners | `scripts/check_secrets.sh origin/personal..HEAD`; push; `pnpm release:test --ref <branch>`; compare the Mac commands in both Mac apps with the source | ENV-3 | Pass | `API-01-release-run.log` | `pgrep: same bytes as the source`; `TeamIdentifier=7Y86YBQ7B4` | all six build jobs succeeded; sign and publish skipped |
| API-02 | `UC-001`-`006`, `DEC-007` | sandbox tests on the oldest hosted macOS | `pnpm -C autobyteus-server-ts build`; `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances`; `vitest run tests/e2e/evaluation-instances -t "EVI-"` | ENV-2 | Pass | `API-02-macos-15-runner.log` | `Tests  84 passed (84)`; `6 passed \| 1 skipped (7)` | the skipped case is the throwaway probe |
| API-03 | `UC-006`, `AC-009` | plain Ubuntu runner: `bwrap` missing, refused, allowed | same suites with the probe case, before and after installing `bubblewrap` and lifting the userns restriction | ENV-2 | Pass | `API-03-ubuntu-runner.log` | `bwrap: not found" answerNamesIt=true`; `setting up uid map: Permission denied" answerNamesIt=true`; `82 passed \| 2 skipped (84)`; `7 passed (7)` | the 2 skipped are Mac-only |
| API-04 | `QR-001`, `REQ-004` | time `prepare` adds | `EvaluationInstanceSandbox.prepare` of the built code, six times | ENV-1 (real home, read only), ENV-5 | Pass | `API-04-prepare-time-mac.log`, `API-04-prepare-time-linux.log` | `median 313.6 ms, worst 525.2 ms`; `median 5.4 ms, worst 9.3 ms` | limit is 1 second |
| API-05 | `UC-003`, `AC-005` | real sandbox | `vitest run tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts tests/unit/evaluation-instances/evaluation-instances.test.ts`; control with the write rule removed | ENV-1 | Pass | `API-05-06-unit-named.log`, `API-05-06-control-mutated.log`, `API-05-06-unit-evaluation.log`, `API-05-06-e2e-evaluation.log` | `40 passed (40)`; control `1 failed` | durable. The first run of the unit and E2E folders together failed to start a server: two shared packages had no `dist`; after `prepare:shared` the E2E file passed `6 passed (6)` |
| API-06 | `UC-007`, `AC-008` | refused start | same command; control with the temporary folder left behind | ENV-1 | Pass | `API-05-06-unit-named.log`, `API-05-06-control-mutated.log` | control `3 failed`, `to deeply equal []` | durable |
| API-07 | gates after the test change | server | `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `module-cycles/check.mjs --ticket` | ENV-1 | Pass | `API-07-gates.log` | `[typecheck] PASS`; `3813 test files in 82 groups`; `no new reciprocal folder pair` | test-file type errors equal the baseline (711) |
| API-08 | build script users | server E2E | `vitest run tests/e2e/memory-sync/memory-sync-large-files.e2e.test.ts tests/e2e/memory-sync/memory-sync-multiprocess.e2e.test.ts` | ENV-1 | Pass | `API-08-e2e-memory-sync.log` | `Tests  5 passed (5)` | |
| API-10 | `UC-001`,`003`,`004`,`005`; `AC-001`, `AC-005`, `AC-007` | built Mac app, real agents | a Claude evaluator with only the two tools and the task runs two Claude tested agents at once on a project with "one heavy test at a time, look first" | ENV-4 | Pass | `API-10-mac-two-instances.log` | `Overlap of the two heavy tests: 109.8 s`; `looked=1` in both | the evaluator used `workFolder` from the tool text alone. One tested agent wrote a rounding bug and no `look.txt`: the model's mistake |
| API-11 | `UC-002`,`003`; `AC-001`, `AC-004` | Codex, Grok inside instances | the same project work, one runtime at a time, each in its own instance (Antigravity: API-14) | ENV-4 | Pass | `API-11-mac-codex-grok.log` | `projects=REFUSED`, `pgrep-outside=1`, `looked=1`, `heavy test passed after 2 minutes` | |
| API-12 | `UC-002`; `AC-004` login shells | each runtime's own shell tool | part of API-10, 11, 14: `command -v`, `pgrep`, `mktemp` in the tool's shell, `bash -lc`, `zsh -lc` | ENV-4 | Pass | `API-10-...log`, `API-11-...log`, `API-14-mac-added-accounts.log` | paths under `<instance ...>/commands/` | Claude Code wraps `pkill` in its own function, so `command -v pkill` prints only `pkill` |
| API-13 | `UC-001`; `AC-006` | instance inside an instance, real agents | an evaluator starts A with an agent that starts B from A's work folder, gets B's agent's answer, stops B | ENV-4 | Pass | `API-13-mac-instance-inside-instance.log` | `outer-note.txt: Operation not permitted`; B's data under `/private/tmp/ei_<A>/` | neither `ps` lists the other's programs; no folder of this node left |
| API-14 | `UC-008`; `AC-006`, `R-2` | added accounts inside instances | select an added Codex account (vault key) and an added Antigravity account, start instances, run a turn each | ENV-4 | Pass | `API-14-mac-added-accounts.log` | `CODEX_HOME=<run root>/data/server-data/agent-runtime-accounts/codex_app_server/e9d66bbc-...`; the conversation written under `<account folder>/.gemini/` | accounts were recorded as a finished sign-in records them |
| API-15 | `UC-007`; `AC-008` | app killed and started again | two instances with heavy tests running; `SIGKILL` the app's main process, then the server it left; start on the same data | ENV-4 | Pass | `API-15-mac-app-killed-and-started-again.log` | step 3: `folders of the two instances: none`, `0 processes` | the server outlives a kill of the main process (known: FU-004 of autobyteus-927, put off by the user, `DEC-039` there) |
| API-16 | `UC-003`; `REQ-004` | web server and browser inside an instance | part of API-10, 11: `python3 -m http.server`, `curl`, headless Chrome | ENV-4 | Pass | `API-10-mac-two-instances.log`, `API-11-mac-codex-grok.log` | `browser.txt` sections | also API-22 (`a local web server answers`) |
| API-18 | `UC-003`,`005`; `AC-008` | stop with a background server inside | a tested agent leaves `nohup` server; stop; control on the installed app 1.5.23 (instances without a sandbox) | ENV-4 | Pass | `API-18-mac-background-program.log` | `127.0.0.1:54141 (LISTEN)` after the stop; control `HTTP 200` | no folder is left; on the Mac the program survives, as before this ticket (FU-006) |
| API-20 | `UC-001`-`005`; `AC-002`, `AC-004`, `AC-005` | Docker image, real agents | a Codex evaluator runs a Codex and an AutoByteus tested agent at once | ENV-5 | Pass | `API-20-docker-linux-real-agents.log` | both `heavy-test.log`: `17:00:56` to `17:02:56`; `projects-entries=0`, `node-db-entries=0`, `pgrep-outside=1`; `instance folders: 0` | |
| API-21 | `AC-010`, `AC-002`, `AC-006` | Linux desktop app on Ubuntu 24.04, real agents | app under Xvfb; evaluator and tested agents on the AutoByteus runtime; package in `~/Documents` | ENV-6 | Pass | `API-21-linux-desktop-app-vm.log` | `overlap ei_1734f0dd5c and ei_9616227b06: 116.4 s`; `private=REFUSED`; `instance folders left: 0` | four instances; the evaluator ran the first two one after the other, then two at once |
| API-22 | `AC-003`, `AC-005`, `AC-008` | installed Windows app | first setup, two instances at once, programs, folders, stop, app quit and start again | ENV-7 | Pass | `API-22-windows-2025-evaluation.log`, `API-22-windows-app-ready.png`, `API-22-windows-first-setup-try.png`, `API-22-windows-check.mjs`, `API-22-windows-stand-in.js`, `API-22-windows-workflow.yml` | `RESULT 32/32 passed`; `"overlapSeconds":90.031` | the first setup try failed (known: FU-009 of autobyteus-927); "Try again" passed |
| API-23 | `UC-001` | built Mac app started as Finder starts it | start with `PATH=/usr/bin:/bin:/usr/sbin:/sbin`; API-13 and API-15 run in it | ENV-4 | Pass | `API-23-mac-finder-environment.log` | `app main process: PATH=/usr/bin:/bin:/usr/sbin:/sbin`; `first PATH entry <tmp>/...ei_54e33c0d24/commands` | |
| API-30 | `UC-008` | `server-lifecycle`, `runtime-accounts`, `others` | Reused `IMP-10` | | Pass | | | only evaluation-instance files, one design document and the build script changed since `d45c913213`; none is driven by it |
| API-31 | - | `others`: scripts, core, web, conversation order, input history | Reused `IMP-32` to `IMP-36` | | Pass | | | nothing they drive changed since `9debbd0313` |
| API-32 | - | `others`: source rules | Reused `IMP-67` | | Pass | | | only two test files changed since `dac1f9ef9c` |

## Acceptance-Criteria Proof

"Existing unit cases" are the cases of `evaluation-instance-sandbox.test.ts` and `sandbox-folders.test.ts`, run in
API-02 and API-03.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-10 (Claude, two at once), API-11 (Codex, Grok), API-14 (Antigravity) | Proven | |
| AC-002 | Yes | API-20 (Docker image), API-21 (desktop app on Ubuntu) | Proven | |
| AC-003 | Yes | API-22 | Proven | A vendor's program in the sandbox inside WSL: `Accepted Unverified Risk (DEC-007)`. The user's Windows PC stayed untouched and no key goes to a runner |
| AC-004 | Yes | existing unit cases and EVI-6 (API-02, 03); API-10, 11, 12, 14, 20 | Proven | macOS 12 to 14: `Accepted Unverified Risk (DEC-007)`, no runner |
| AC-005 | Yes | API-05 with API-02, 03; API-10, 20, 21, 22 | Proven | |
| AC-006 | Yes | existing unit cases, also a runtime under the node's data folder (API-02, 03); EVI-6; API-13, 14, 21 | Proven | |
| AC-007 | Yes | API-10, 20, 21 | Proven | |
| AC-008 | Yes | API-06; EVI-1 to 3 (API-02, 03); API-15; API-22 | Proven | |
| AC-009 | Yes | API-03; existing unit cases (API-02) | Proven | |
| AC-010 | Yes | API-21 | Proven | The AppImage was put in place by hand with the installer's profile text: the installer takes a signed release |
| QR-001 | No | API-04; starts of 2.9 to 5.4 s in API-10, 21 | Proven | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 96% | all ten criteria, table above | parts `DEC-007` accepts are left out | - |
| Changed-boundary execution directness | 80% | 96% | the real sandbox on Mac, Linux, Docker and Windows with real start and stop | Windows with a stand-in model | the user's PC, once released |
| Cross-boundary integration realism and mock gap | 60% | 95% | Claude, Codex, Grok, Antigravity, AutoByteus runtimes real | added Claude and Grok accounts not tried (Codex and Antigravity were) | a signed-in second account |
| Environment, configuration, identity, and fixture fidelity | 70% | 95% | built and signed apps of the release run, shipped userns restriction, Finder's environment, added accounts | accounts recorded directly, not by a browser sign-in; app not double-clicked from `/Applications` | an installed release |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | no sandbox (missing, refused), refused start, stop, app kill and restart, quit and restart, nesting, background programs | normal quit on the Mac with instances running was not repeated live (unit cases; live on Windows) | - |
| User-surface, browser, and desktop-shell confidence | 55% | 95% | Mac signed build, Linux AppImage, Windows installed app; no UI change | as above | - |
| Durable regression coverage quality and relevance | 95% | 95% | unit cases in the real sandbox, EVI-1 to 6, two extensions with failing controls | real runtimes are not in automatic tests | - |

- Overall post-repository confidence: 74%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories (515/7, 667/7)
- Every critical acceptance criterion directly proven, apart from accepted-risk parts: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - FU-006: on the Mac a program a tested agent left in the background survives the stop, still sandboxed (behaviour of
    evaluation instances before this ticket).
  - Known before this ticket, seen again: a force quit leaves the app's server, its instances and their agents running
    (FU-004 of autobyteus-927, put off by the user); the Windows app's first setup on a fresh machine can fail once with
    a network message (FU-009 of autobyteus-927).
  - The known limits of `autobyteus-server-ts/docs/modules/evaluation_instances.md` (`dash`, Java, Swift and
    `/usr/bin/mktemp` by full path, a user's own shell file).
  - Two evaluations side by side cannot test a project's "one at a time" rule: intended (`AC-001`); FU-001 covers the
    evaluation skill's wording.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation`, `Lifecycle`, `Live API`, `CLI` (Docker, VM, runners)
- Gap addressed: whether real runtimes work inside the sandbox on each system, and what the built apps do. Repository
  tests use a stand-in model and source builds.
- Browser validation needed: no; the change has no UI.

## Desktop Application Validation

- Approach: as planned, with API-23 on this Mac instead of a macOS VM.
- Shell-specific or lifecycle cases: API-01, 15, 21, 22, 23. No web-equivalent behavior changed.
- Effect on any already-running desktop application: `None`. The user's app and data were not used. The vault's sharing
  node and the API-18 control ran the installed app's program on their own data folders.
- Behavior not directly proven: none with a confidence consequence beyond the scorecard.

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility: `No`
- Upstream recipient notified: none needed

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes` (commit `9ad736e4f9`)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts` | Updated: in the real sandbox every closed place is read, written over, added to and removed from, and stays as it was | API-05 | - |
| `autobyteus-server-ts/tests/unit/evaluation-instances/evaluation-instances.test.ts` | Updated: the three refused starts leave no temporary folder | API-06 | - |

- Added, updated or moved paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model on runners and in EVI cases | stand-in model, invented keys | no key goes to a runner (`DEC-007`) | on Windows no vendor program ran inside the sandbox |
| Added accounts | folder and `accounts.json` entry as a sign-in writes them | the sign-in opens a browser on the user's Mac | the browser sign-in itself is unchanged code and untested here |
| Linux installer | AppImage placed by hand with the installer's profile text | it takes a signed release | the installer is unchanged |
| Finder's start of an app | `env -i` with Finder's `PATH` | a double click would use the user's own app slot and data | LaunchServices itself was not exercised |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated app instances, their servers, sampler and watcher | Yes | stopped | no process left |
| Marker process, vault sharing node (port 29780) | Yes | ended | port free |
| Docker container `e2e1050-node` | Yes | `docker rm -f -v` | gone; the image predates this run and stays |
| Linux VM and Lima | Yes | deleted | gone |
| Branches `e2e/1050-sandbox`, `e2e/1050-windows`, their worktrees and three runs | Yes | deleted | gone. The release run `53000262168` and its artifacts stay (ticket branch) |
| 14 scratch folders under `/private/tmp`, including a copied Antigravity token and a Codex key file | Yes | deleted | gone; `~/.codex/auth.json` (only linked to) unchanged |
| 17 Claude Code and Grok session folders named after this run's folders and nodes | Yes | deleted | the solution designer's `probe1050` folders left alone |
| Lifecycle E2E's `dist` folders of two shared packages | Yes | removed | done |

Three things that happened on the user's Mac and should be known:

- Trying to add a runtime account through the API started a browser sign-in. A sign-in page may have opened once. It was
  ended within seconds; nothing was signed in.
- The outside watcher copied work and memory files of another test node's instances on this Mac into the scratch folder.
  I deleted those copies without reading them and restricted the watcher to my own node.
- Real-model turns used the user's signed-in plans (Claude, Codex, Grok, Antigravity).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, user-only or accepted as unverified risk: parts of `AC-003` and `AC-004` as `DEC-007` accepts them
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: not a failure
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: this round added follow-up FU-006. Its rows FU-005 and FU-007 are withdrawn as repeats of autobyteus-927's.
