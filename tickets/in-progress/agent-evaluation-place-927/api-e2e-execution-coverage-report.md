# API/E2E Execution Coverage Report

autobyteus-927 part 1: the tools `start_evaluation_instance` and `stop_evaluation_instance`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`, with its
  section "Round 2"
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; source review passed again (CRR-003, round 3), after SR-054, IR-002, IR-003
- Prior round reviewed: 1 (`API-REV-001`, `Fail`, 91%: API-22)
- Base merged since the prior round: `No` (`origin/personal` is not merged). Source under test as `556e7b04d2`; HEAD
  `83aa105d87` adds only ticket files.
- Deviations from the investigation's plan, and why: API-26 (a control with no evaluation instance) added, through its
  reality check, when API-23 and API-25 found some of Codex's and Grok's own files gone or rewritten. The first desktop
  build came out as the "enterprise" flavor (guessed from branch names); it was packaged again as "personal", as in
  round 1, and only that build was tested.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927/tickets/in-progress/agent-evaluation-place-927/evidence/`
  (round 2 files start with `R2-`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `83aa105d87` (source as `556e7b04d2`) plus this round's test case and probes | macOS 25.6.0 arm64, Node 22.23.1 | built server, rebuilt this round | own data, HOME and TMPDIR per run, allowlisted environment, loopback, invented keys; load 25 to 45 on 10 cores |
| ENV-2 | same | same | same | the test node uses this computer's real `HOME`, `USER`, `LOGNAME` for the signed-in CLIs (claude 2.1.358, agy 1.6.6, grok 2.0.31); codex-cli 0.180.0 runs a scripted model in a test `CODEX_HOME` |
| ENV-3 | same | same | desktop app rebuilt from this source, personal flavor, unsigned local build (without the web type gate, FU-002) | `isolated-app start --from-worktree`: private data root and ports; real Claude sign-in |
| ENV-4 | same | Docker Desktop linux/arm64, Ubuntu 24.04, Node 22 | release image rebuilt from this source with `Dockerfile.monorepo`; runtimes from the node's own install | test-owned container and volumes, no published port, scripted model inside, invented keys |
| ENV-5 | `bc1bc37d51` (round 1) | same | the WSL image layer on round 1's image | reused result only |

## Cases

`R1` is round 1 (source `6d5ade92b9`). A reused result is listed with why it still holds.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-009; AC-013 | server shutdown | Reused `IMP-01`, `IMP-02` | — | Pass | — | — | no shutdown source changed |
| API-02 | REQ-016 | unit and `others` layers of the picked groups | Reused `IMP-25`, `IMP-27` | — | Pass | — | — | run on `556e7b04d2`; 186 `others` tests |
| API-03 | AC-012, AC-013, AC-023, AC-025 | the feature's unit tests | Reused `IMP-25` (48 tests) | — | Pass | — | — | run on `556e7b04d2` |
| API-04 | — | typecheck, module cycles, catalog, architecture | `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:module-cycles --ticket`; `pnpm check:test-catalog`; `vitest run tests/architecture` | ENV-1 | Pass | `R2-API-04-static-checks.log` | "production errors: 0; test-file errors: 712 in 242 files (baseline 712 …)"; "Tests  91 passed (91)" | run after this round's test change |
| API-05 | UC-009, UC-011; AC-013, AC-023 | whole area on a built server | Reused `IMP-29`, `IMP-30` | — | Pass | — | — | Mac only on the new code; Linux is API-17 |
| API-06 | UC-012; REQ-016 | ungated server e2e of the picked groups | Reused R1 | ENV-1 (R1) | Pass | `API-06-server-e2e-picked-groups.log` | "Tests  183 passed \| 707 skipped (890)" | the diff removes one dependency from the composition and changes two texts; no other test names the tools |
| API-07 | UC-007; design limit 6 | six real instances; the seventh refused | `node probes/api-e2e/lifecycle.mjs` | ENV-1 | Pass | `R2-API-07-13-limit-team-delete.log` | "six instances run at once"; "of all the instances started, no process runs"; "all 13 checks passed" | |
| API-08 | UC-002, UC-014; AC-025; DEC-037 | copied keys reach stand-ins | Reused R1 | ENV-1 (R1) | Pass | `API-08-deepseek-and-native-stand-in.log` | "all 10 checks passed" | the instance's environment is built as before |
| API-09 | UC-008; AC-025 | a missing login or key is named | Reused R1 | ENV-1 (R1) | Pass | `API-09-missing-login-or-key-named.log` | "all 7 checks passed" | same |
| API-10 | UC-002; AC-025, AC-012 | the added account in use; its chats stay | `node probes/api-e2e/added-account.mjs` | ENV-2 | Pass | `R2-API-10-added-accounts.log` | "after the stop the chats are still in the added accounts' folders"; "all 17 checks passed" | |
| API-11 | UC-002, UC-006, UC-007; AC-025 | team on four vendor runtimes with tools and a delegation; old and new at once | Reused R1, start and run only | ENV-2 (R1) | Pass | `API-11-team-and-chats-removed.log` | "all 24 checks passed" | its chat-removal checks assert what DEC-040 dropped; API-23 replaces them; the probe is removed |
| API-12 | UC-014; AC-023 | the tools called by a builder on each runtime | Reused R1 | ENV-2 (R1) | Pass | `API-12-builder-on-each-runtime.log` | "all 5 checks passed" | only two texts changed; API-14 uses a real Claude builder on them |
| API-13 | UC-011; AC-023 | stopped team, deleted conversation | `node probes/api-e2e/lifecycle.mjs` | ENV-1 | Pass | `R2-API-07-13-limit-team-delete.log` | "the stopped team's instance is removed {\"seconds\":\"75.7\"}"; "the deleted conversation's instance is removed" | |
| API-14 | UC-014, UC-009; AC-012, AC-013 | built desktop app, real Claude builder, no key: test, then quit during a test | `node probes/api-e2e/journey.mjs` | ENV-3 | Pass | `R2-API-14-built-app-journey.log` | "none of the instance's processes runs"; "every tested chat is still in ~/.claude"; "the app's own data folder holds nothing"; "all 19 checks passed" | |
| API-15 | UC-009; AC-013, AC-023 | force quit of the built app during a test | `node probes/api-e2e/force-quit.mjs <app> instance` | ENV-3 | Pass, with AC-013's named limit | `R2-API-15-force-quit-during-a-test.log` | "the app's server IS STILL RUNNING"; "EADDRINUSE"; "after a start of the app that works, nothing of the instance is left" | the limit is DEC-039 / FU-004; the control without an instance is R1's |
| API-16 | UC-014; AC-023 | 60 minutes without a record change | Reused R1 | ENV-1 (R1) | Pass | `API-16-idle-60-minutes.log` | "all 10 checks passed" | the idle trigger is unchanged; the removal it calls is API-07 and API-13 |
| API-17 | UC-002; AC-025, AC-012, AC-013; DEC-038 | Linux release image: six runtimes answer in an instance; chats after the stop; the node's server killed with an instance running | `run-linux.sh`; `docker exec <container> node /probe/linux.mjs` | ENV-4 | Pass | `R2-API-17-linux-release-image.log` | "none of the instance's processes runs"; "the node's data folder holds nothing of the test run"; "after the server is killed: … {\"seconds\":0.519}"; "1 check(s) failed, 49 passed" | the one failing line is Codex deleting its own shell snapshot, shown in the same container with no AutoByteus |
| API-18 | UC-002; AC-025; DEC-038 | the WSL image layer's node | Reused R1 | ENV-5 | Pass | `API-18-wsl-image-layer.log` | "all 29 checks passed" | the layer differs in how programs launch, unchanged; the removed code was platform-independent |
| API-19 | UC-002; AC-025 | keys from a second node's shared Key Vault | DUR-01 (EVI-4) | ENV-1 | Pass | `R2-DUR-01-API-24-durable-e2e.log` | "EVI-4 …" | |
| API-20 | UC-002; AC-025 | Codex with the real default account | Reused `IMP-11` | — | Pass | — | — | start and run path unchanged |
| API-21 | UC-009; AC-023 | an instance whose server ends by itself | `node probes/api-e2e/instance-ends.mjs` | ENV-1 | Pass | `R2-API-21-instance-ends-by-itself.log` | "no folder, no process of either instance"; "all 6 checks passed" | |
| API-23 | UC-002, UC-014; **AC-012**, AC-023; DEC-040 | tested agents on Claude, Antigravity, Grok, Codex: chats and long outputs after the stop | `node probes/api-e2e/chats-stay.mjs` | ENV-2 | Pass | `R2-API-23-25-chats-stay-after-stop-and-kill.log`, `R2-API-26-control-without-instance.log` | "after the stop: none of the instance's processes runs"; "every file that held the tested agent's output still holds all of it" (four runtimes) | 10 processes before the stop, none after. One failing line is Codex removing its own shell snapshot: see below |
| API-24 | UC-007; REQ-013, CR-001 | the refusal on a relayed node | DUR-01 (EVI-5) | ENV-1 | Pass | `R2-DUR-01-API-24-durable-e2e.log` | "EVI-5 refuses an instance on a node that takes its models from another node's relay" | the node has the relay-peer setting and no paired peer: the refusal comes before anything would reach one |
| API-25 | UC-009; **AC-013**, AC-023 | the app's server killed while the four tested agents run a command | second half of `chats-stay.mjs` | ENV-2 | Pass | `R2-API-23-25-chats-stay-after-stop-and-kill.log`, `R2-API-26-control-without-instance.log` | "after the server is killed: none of the instance's processes runs {\"seconds\":2.277}"; "after the next start: the instance's folder is gone" | the other failing lines are Grok's and Codex's own files: see below |
| API-26 | UC-002; AC-012 | control: the same runs with no evaluation instance, ended by quit and by kill | `CONTROL=1 node probes/api-e2e/chats-stay.mjs grok_build,codex_app_server` | ENV-2 | Pass | `R2-API-26-control-without-instance.log` | the same files removed and rewritten, on the node itself | |
| DUR-01 | UC-014, UC-009; AC-012, AC-013, AC-023, AC-025 | built servers, scripted model | `env -i … vitest run tests/e2e/evaluation-instances --no-watch` | ENV-1 | Pass | `R2-DUR-01-API-24-durable-e2e.log` | "Tests  5 passed (5)" | |

API-22 (round 1, `Fail`) is no longer a case: it expected nothing of a test to stay in the user's home, which DEC-040 and
the changed AC-012 dropped. API-23 takes its place with the opposite expectation.

### Files the runtimes change themselves

API-23 and API-25 report 7 failing lines of 51. They name only these files, and API-26 shows the same ones change in the
same way when there is no evaluation instance at all:

| File | When | API-23/25 (instance) | API-26 (no instance) |
| --- | --- | --- | --- |
| Codex `shell_snapshots/<chat>.sh` | its program ends (stop, quit, kill) | removed | removed |
| Grok `agent-host/sessions/<chat>/grok-started-run` | killed during a turn | removed | removed |
| Grok `agent-transcripts/<chat>.jsonl`, `grok-last-active-at`, `meta.json`, `terminals/<n>.txt` | killed during a turn | rewritten | rewritten |

No source file of the app names any of them. The chats and outputs stay. So AC-012's "as after a normal chat" holds.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-012 | Yes | API-14 (no key, no question, instance and app data clean), API-23, API-17, API-26, DUR-01 (EVI-1) | Proven | The limits AC-012 itself names stay: a program a tested agent detached goes on (E-45); the runtimes' chats stay |
| AC-013 | Yes | API-14 (quit), API-15 (force quit), API-25 (server killed, real runtimes), API-17 (Linux, killed), DUR-01 (EVI-3) | Proven, with the limit AC-013 names | DEC-039, seen again in API-15: after a force quit of the desktop app the app's server goes on and the next start fails until it is ended; the instance goes with that server |
| AC-023 | Yes | API-07, API-13, API-16, API-21, API-23, DUR-01 (EVI-2, EVI-3) | Proven | |
| AC-025 | Yes | API-08, API-09, API-10, API-11, API-17, API-19, API-20, API-23 | Proven, apart from the parts below | **Accepted:** a real provider accepting a copied key (DEC-037); Windows app, WSL kernel, x64 (DEC-038). **Only the user can check:** a second, signed-in Grok account answering in an instance, and a signed-in added Claude account through the tools (the design's trial E-38 showed the variable works with the user's added Claude account). Tried: the added account folders are handed to the instance, and one without a sign-in is named as not signed in although the default one is signed in; a sign-in needs the user's own browser and a second subscription |

The reviewer's three untested points: (1) the changed code ran on the four vendor runtimes, the built desktop app and
Linux; after stop, quit and kill no instance process or folder is left (API-14, API-15, API-17, API-21, API-23, API-25).
(2) The probes expect the chats to stay, and they do. (3) The refusal on a relayed node names its reason (API-24).

## Validation Confidence Scorecard (Mandatory)

Post-repository: after API-01 to API-06, DUR-01 (with API-24) and the reused results.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80 | 97 | all four criteria, above | none within scope beyond the listed accepted and user-only parts | — |
| Changed-boundary execution directness | 90 | 98 | real server processes, tools, vendor programs, built app | none material | — |
| Cross-boundary integration realism and mock gap | 70 | 95 | API-10, API-14, API-17, API-23, API-25 | Codex as a tested agent ran a scripted model (real account: IMP-11); vendors' file layouts change with their versions | a real Codex turn once more |
| Environment, configuration, identity, and fixture fidelity | 75 | 95 | ENV-1 to ENV-4 | unsigned local app build; Windows accepted (DEC-038) | the Windows check of part 2 |
| Failure, edge-case, lifecycle, and recovery evidence | 90 | 96 | API-07, API-13, API-15, API-17, API-21, API-23 to API-25, DUR-01 | the force-quit limit, pre-existing and named in AC-013 | FU-004 |
| User-surface, browser, and desktop-shell confidence | 60 | 95 | API-14, API-15 | signed release build not tried | release build |
| Durable regression coverage quality and relevance | 92 | 95 | DUR-01 (5 tests), the unit tests of `IMP-25` | that the runtimes' chats stay has no durable case: it needs vendor programs and sign-ins (API-23 is the probe) | — |

- Overall post-repository confidence: 80%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: Windows until part 2; vendors' file layouts changing; the app's force-quit limit (FU-004).

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run (API-07 to API-26).
- Execution mode: `Live API`, `Project Desktop Validation`, `Lifecycle`.
- Gap it addressed: repository tests replace the vendor programs, their sign-ins and their files, and run no desktop app.
  No vendor program and no built app had run on the changed removal.
- Browser validation needed: no; no web file changed.

## Desktop Application Validation

- Approach executed: the branch's desktop app, rebuilt from the new source, in an isolated instance (API-14, API-15).
- Web-equivalent behavior: none changed. Shell and lifecycle: stop, quit, force quit, next start.
- Effect on any already-running desktop application: `None`. Other isolated test apps from `/Users/Shared/qcapp` were
  running; they are not mine and no process of theirs was signalled.
- Not directly proven: the signed, packaged release build.

## Persisted-Data Transition Checks

Not applicable: only a new temporary folder; no stored format changed. `instance.json` now holds `{pid}`; an instance
folder lives only as long as its instance.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the chat removal and its tests are gone)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: none
- Upstream recipient notified: none

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | Updated: EVI-5 added; `node()` takes extra server settings (round 2). The file is new in this ticket (round 1) and has not had a test-code review | DUR-01, API-19, API-24 | |
| `TEST-CATALOG.md` (group `evaluation-instances`: the e2e folder) | Updated (round 1) | DUR-01 | |

- Added, updated or moved paths attached for proportional test-code review: `Yes`

Probes (ticket evidence, not durable coverage): `long-output.mjs` is now `chats-stay.mjs`; `team-and-chats.mjs` removed
(last at `f737505770`); `added-account.mjs`, `journey.mjs`, `linux.mjs` expect the chats to stay; they, `lifecycle.mjs`
and `instance-ends.mjs` check the whole process tree; `codex-snapshot-control.mjs` added.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers for AutoByteus and DeepSeek Harness, and vendor runtimes in the container | scripted model on loopback, invented keys | TESTING.md forbids real keys in test instances (DEC-037) | a real provider accepting the copied key |
| Codex's model | scripted model, real Codex program, test `CODEX_HOME` | keeps the test's Codex chats out of the user's home; the account was at its usage limit in round 1 | the real-account turn is IMP-11's |
| Relay node of a relayed node | the relay-peer setting only | the refusal comes before anything would reach a relay | none for the refusal |
| Windows, WSL | the Linux image on arm64; round 1's WSL layer | no Windows PC (DEC-038) | WSL kernel, x64, Windows app |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes under `probes/api-e2e/` | Yes | kept as evidence | committed |
| Test nodes and instances | Yes | stopped by exact pid | no process of this run left; no instance folder left in the temporary folder |
| Isolated desktop app instance | Yes | `isolated-app stop` | data root removed |
| Container `autobyteus-927-api17`, its two volumes, image `autobyteus-927-release:arm64` | Yes | removed by exact name | containers and volumes as before the run; one image more, `nginx:alpine`, pulled by someone else meanwhile, left |
| Docker build cache of the image builds (12.4 GB after round 1, 19.9 GB now; none before round 1) | Yes | left: TESTING.md allows no prune command | `docker builder prune` reclaims it |
| Test chats in this computer's Claude, Antigravity and Grok homes (14) and the folders named after this run's folders | Yes | removed by exact ID with the removal code of `6d5ade92b9`, then the folders by exact name | no file is named after one. Vendors' own logs, indexes and `conversation_summaries.db` rows naming the test paths are left; vendor databases are not edited |
| 12 Claude Code temporary folders of round 1's runs in `/private/tmp/claude-501/` | Yes (round 1 did not remove them) | removed by exact name | gone |
| Run folders, copied Antigravity token, build output of the two SDK packages | Yes | removed | removed; the gitignored app build in `autobyteus-web/electron-dist/` is left with the worktree |
| User's running app, its data, node containers, CLI settings | No | not touched | CLI settings files unchanged (API-10) |

## Preliminary Classification

`N/A` — no failing case.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-025 parts accepted (DEC-037,
  DEC-038) and one only the user can check (a second signed-in Grok or added Claude account).
- Evidence decisions requested: none this round.
- Preliminary classification and recommended owner: none.
- Next recipient from `get_handoff_rules`: `/code_reviewer` (successful validation on the reviewed route: proportional
  test-code review)
- Notes: nothing open from round 1 (API-22 fell away with DEC-040; CR-001 fixed and seen on a built server in API-24;
  CR-002 and CR-003 fixed in the documents, per CRR-003). Carried, by design: a Grok key written by hand into the node's `.env` is not passed to an
  instance. Shared keys a node already holds stay usable for up to 24 hours after the sharing node goes off. A computer
  asleep for more than 60 minutes loses its instance by the idle rule.
