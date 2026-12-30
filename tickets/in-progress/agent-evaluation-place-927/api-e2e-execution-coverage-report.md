# API/E2E Execution Coverage Report

autobyteus-927 part 1: the tools `start_evaluation_instance` and `stop_evaluation_instance`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review passed (CRR-001)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No` (`origin/personal` is not merged; source as `6d5ade92b9`)
- Deviations from the investigation's plan, and why: API-20 added (reuse of IMP-11 for Codex with the real default
  account, whose limit was reached later that day). API-15 gained a control force quit without an evaluation instance.
  API-21 (an instance that ends by itself) and API-22 (long command output of a tested agent) added after the planned
  round, each through its reality check; API-22 came from a file Grok had left after a builder's chat in API-12. The
  static checks of API-02 and API-04 were rerun on the tested commit instead of only reused.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927/tickets/in-progress/agent-evaluation-place-927/evidence/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `bc1bc37d51` (source as `6d5ade92b9`) plus this round's tests | macOS 25.6.0 arm64, Node 22.23.1 | built server `autobyteus-server-ts/dist` | own data, HOME and TMPDIR per run, allowlisted environment, loopback, invented keys; load 25 to 40 on 10 cores |
| ENV-2 | same | same | same | the test node uses this computer's real `HOME`, `USER`, `LOGNAME` for the signed-in CLIs (claude 2.1.358, agy 1.6.5, grok 2.0.31, codex-cli 0.180.0, dsh 0.4.0-rc.2) |
| ENV-3 | same | same | desktop app of this branch, personal flavor, unsigned local build (without the web type gate, FU-002) | `isolated-app start --from-worktree`: private data root and ports; real Claude sign-in |
| ENV-4 | same | Docker Desktop linux/arm64 (kernel 6.12.54-linuxkit), Ubuntu 24.04.5, Node 22.23.5 | image built from this source with the release `Dockerfile.monorepo`; runtimes from the node's own install | test-owned container and volumes, no published port, scripted model inside, invented keys |
| ENV-5 | same | same | ENV-4's image with `docker/wsl/Dockerfile.wsl` on top; node started by `autobyteus-wsl-start --start`, uid 1000 | same; `docker run --init`, `SYS_ADMIN` for the layer's mount |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-009; AC-013 | server shutdown | Reused `IMP-01`, `IMP-02` | — | Pass | — | — | no shutdown source changed since `8c5c6bb348` |
| API-02 | REQ-016 | unit, integration, journal, architecture of the picked groups | Reused `IMP-04`, `IMP-05`; `vitest run tests/architecture` rerun | ENV-1 | Pass | `API-02-04-static-checks.log` | "Tests  91 passed (91)" | since `f1a080e2b8` only the feature's own files changed (API-03, API-06) |
| API-03 | AC-012, AC-013, AC-023, AC-025 | the feature's unit tests | Reused `IMP-13` (58 tests) | — | Pass | — | — | source unchanged since `6d5ade92b9` |
| API-04 | — | typecheck, module cycles, catalog, hygiene | Reused `IMP-06`, `IMP-09`, `IMP-10`; cycles and catalog rerun | ENV-1 | Pass | `API-02-04-static-checks.log` | "result: no new reciprocal folder pair (exit 0)"; "81 groups, 765 folder lines; OK" | three review findings of the cycle check are those the implementation recorded |
| API-05 | UC-009, UC-011; AC-013, AC-023 | whole area on a built server on Linux, fake model | Reused `IMP-14` (28 checks) | — | Pass | — | — | source unchanged since |
| API-06 | UC-012; REQ-016 | ungated server e2e of the picked groups | `env -i … HOME=<temp> vitest run --no-watch <168 files>` in `autobyteus-server-ts` | ENV-1 | Pass | `API-06-server-e2e-picked-groups.log` | "Tests  183 passed \| 707 skipped (890)" | 126 files are gated runtime or provider suites and skip |
| API-07 | UC-007; design limit 6 | six real instances; the seventh refused; freed place used | `node probes/api-e2e/lifecycle.mjs` | ENV-1 | Pass | `API-07-13-limit-team-delete.log` | "six instances run at once"; "EVALUATION_INSTANCE_LIMIT_REACHED"; "all 12 checks passed" | resident memory 255 to 296 MB each |
| API-08 | UC-002, UC-014; AC-025; DEC-037.1/.2 | copied keys reach the providers' addresses (stand-ins) | `node probes/api-e2e/deepseek.mjs` | ENV-1 | Pass | `API-08-deepseek-and-native-stand-in.log` | "deepseek_harness: a run in the instance reaches the stand-in with exactly the copied key"; "all 10 checks passed" | invented keys only |
| API-09 | UC-008; AC-025 | a missing login or key is named, per runtime | `node probes/api-e2e/missing-login.mjs` | ENV-1 | Pass | `API-09-missing-login-or-key-named.log` | "all 7 checks passed" | all six runtimes |
| API-10 | UC-002; AC-025 | the added account in use | `node probes/api-e2e/added-account.mjs` | ENV-2 | Pass | `API-10-added-accounts.log` | "all 17 checks passed"; "a run in the instance answers with the added account" (Antigravity) | Codex's added account reaches the provider and is at its usage limit, as in the app; added Claude and Grok accounts without a sign-in are named as not signed in |
| API-11 | UC-002, UC-006, UC-007; AC-012, AC-025 | team on four vendor runtimes with tools and a delegation; old and new at once; content search after removal | `node probes/api-e2e/team-and-chats.mjs` | ENV-2 | Pass | `API-11-team-and-chats-removed.log`, `API-11-team-and-chats-first-run.log` | "all 24 checks passed" | short outputs only; API-22 is the long-output case. The first run's fails were the probe's turn-end detection and leftovers since judged (Claude's empty temporary folders, Codex's deleted bytes, CR-003) |
| API-12 | UC-014; AC-012, AC-023 | the two tools called by a real builder on Claude, Antigravity, Grok, Codex | `node probes/api-e2e/caller-runtimes.mjs` | ENV-2 | Pass | `API-12-builder-on-each-runtime.log` | four "its stop removed the instance"; "all 5 checks passed" (Codex rerun) | Codex with a scripted model (account at its limit) |
| API-13 | UC-011; AC-023 | stopped team, stopped and deleted conversation | `node probes/api-e2e/lifecycle.mjs` | ENV-1 | Pass | `API-07-13-limit-team-delete.log` | "the stopped team's instance is removed {\"seconds\":\"81.3\"}"; "the deleted conversation's instance is removed" | |
| API-14 | UC-014; AC-012 | built desktop app, real Claude builder, no key | `node probes/api-e2e/journey.mjs` | ENV-3 | Pass | `API-14-built-app-journey.log` | "no approval, key or sign-in was asked for"; "all 15 checks passed" | includes a quit during a test |
| API-15 | UC-009; AC-013, AC-023 | quit and force quit of the built app during a test | `journey.mjs`; `node probes/api-e2e/force-quit.mjs <app> control\|instance` | ENV-3 | Pass with a stated limit | `API-15-quit-and-force-quit-during-a-test.log` | "RESULT (control): … the app's server IS STILL RUNNING"; "after a start of the app that works, nothing of the instance is left" | the force-quit limit is pre-existing, with no instance too: FU-004, outside this ticket |
| API-16 | UC-014; AC-023 | 60 minutes without a record change, real clock | `node probes/api-e2e/idle.mjs` | ENV-1 | Pass | `API-16-idle-60-minutes.log` | "is removed shortly after 60 minutes {\"minutesAfterReady\":\"60.97\"}"; "without use {\"minutesAfterUse\":\"60.94\"}"; "all 10 checks passed" | |
| API-17 | UC-002; AC-025; DEC-038 | Linux release image: six runtimes answer in an instance; removal by name and content | `docker exec <container> node /probe/linux.mjs` | ENV-4 | Pass | `API-17-linux-release-image.log` | "all 34 checks passed" | short outputs only |
| API-18 | UC-002; AC-025; DEC-038 | the WSL image layer's node | `wsl-up.sh`, `linux.mjs` | ENV-5 | Pass | `API-18-wsl-image-layer.log` | "all 29 checks passed"; run 3 "1 check(s) failed, 33 passed" | run 3's one fail is the node's own control run for DeepSeek, which the test's preload cannot reach; run 1's three fails were the test setup (file header) |
| API-19 | UC-002; AC-025; DEC-037.3 | keys from a second node's shared Key Vault; also with that node off | in DUR-01 (EVI-4) | ENV-1 | Pass | `DUR-01-evaluation-instance-e2e.log` | "EVI-4 hands the instance the keys of the node that shares them, and names them when that node is off" | |
| API-20 | UC-002; AC-025 | Codex with the real default account answers in an instance | Reused `IMP-11` | — | Pass | — | — | since `ccc818a459` only the chat-removal owner, its test and its document changed |
| API-21 | UC-009; AC-023 | an instance whose server ends by itself | `node probes/api-e2e/instance-ends.mjs` | ENV-1 | Pass | `API-21-instance-ends-by-itself.log` | "its folder is removed once its server has ended by itself"; "all 6 checks passed" | |
| **API-22** | UC-002, UC-014; **AC-012**; REQ-016 | a tested agent's long command output, after removal | `node probes/api-e2e/long-output.mjs` | ENV-2 | **Fail** | `API-22-grok-long-output-stays.log` | "FAIL grok_build: after the stop no file in the user's home holds the tested agent's output" | Claude, Antigravity and Codex pass. Grok keeps the whole output (274893 bytes, 6000 lines) |
| DUR-01 | UC-014, UC-009; AC-012, AC-013, AC-023, AC-025 | built servers, scripted model: start, run, stop, keys, shared vault, restart sweep | `env -i … vitest run tests/e2e/evaluation-instances --no-watch` | ENV-1 | Pass | `DUR-01-evaluation-instance-e2e.log` | "Tests  4 passed (4)" | first run 3 of 4: the stand-in's own parsing |

### The failing case

- **Sequence.** The builder starts an instance, the tested Grok agent runs a command with a long output, the builder
  stops the instance. Nothing is held, delayed or timed. The builder is scripted; the tested agent is the real Grok
  2.0.31 with this computer's sign-in; the prompt names the command.
- **Expected.** As for every test chat (AC-012; design-spec, "The test chats"): after the removal nothing of it stays in
  the user's home.
- **Observed.** `~/.grok/agent-host/projects/<workspace>/agent-tools/<uuid>.txt` stays, with all 6000 lines. Its name is
  not the chat's ID. Its folder is named after the workspace, so it can hold files of other chats of the same folder,
  the user's included. Seen in three runs; also after the node's own close.
- **Where it comes from.** `vendor-chat-removal.ts` deletes, for Grok, the entries whose name holds the chat's ID, in the
  places the design names (`agent-transcripts`, not `agent-tools`). The design's evidence E-43 ("every file and folder
  of that chat has this ID in its name") was taken from one short turn and does not hold for long output.
- **What a fix can use.** Before the removal, the chat's own `agent-host/sessions/<chat ID>/session.sqlite` names the
  file. No other place in `~/.grok` or in the instance's records did.
- **Preliminary classification:** `Design Impact`. The design's rule (delete only entries carrying a complete chat ID)
  cannot reach the file, and a new rule has to say which files belong to a test chat without touching the user's.
  Recommended owner: Solution Designer.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-012 | Yes | API-14, API-11, DUR-01 prove it for Claude and for short runs on every vendor; **API-22 fails it** | **Not Proven** | Fails for a Grok agent with a long output. Separate known limits, not counted: a detached program (E-45); Antigravity's `conversation_summaries.db` keeps a row with the chat's folder and first prompt (CR-003, no document says so yet) |
| AC-013 | Yes | API-14, API-15, DUR-01 (EVI-3), API-05 | Proven, with one limit | After a force quit of the desktop app during a command, the app's own server survives and the next launch fails ("address already in use"), with or without an instance (pre-existing, deferred by the user before; FU-004). Once the app starts again, nothing of the instance is left and the conversation goes on. Whether AC-013 names this as a known limit is the Solution Designer's call |
| AC-023 | Yes | API-07, API-13, API-16, API-21, DUR-01 | Proven | |
| AC-025 | Yes | API-08, API-09, API-10, API-11, API-17, API-18, API-19, API-20 | Proven, apart from the parts below | **Accepted:** a real provider accepting a copied key (DEC-037); Windows app, WSL kernel, x64 (DEC-038). **Only the user can check:** a second, signed-in Grok account answering in an instance, and a signed-in added Claude account through the tools (the design's trial E-38 showed the variable works with the user's added Claude account). Tried: added account folders are handed to the instance, and one without a sign-in is named as not signed in although the default one is signed in; a sign-in needs the user's own browser and a second subscription |

## Validation Confidence Scorecard (Mandatory)

Post-repository: after API-01 to API-06 and DUR-01.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70 | 75 | API-07 to API-22 | AC-012 fails for Grok | the fix and a rerun of API-22 |
| Changed-boundary execution directness | 88 | 97 | real instances, tools, processes, vendor programs | none material | — |
| Cross-boundary integration realism and mock gap | 60 | 93 | API-10 to API-14, API-17, API-22 | vendor file layouts change with their versions; Codex as tested agent used a scripted model this round (real account in IMP-11) | long and unusual outputs per vendor version |
| Environment, configuration, identity, and fixture fidelity | 65 | 95 | ENV-1 to ENV-5 | unsigned local app build; Windows accepted (DEC-038) | the Windows check of part 2 |
| Failure, edge-case, lifecycle, and recovery evidence | 85 | 92 | API-07, API-13, API-15, API-16, API-21, DUR-01 | the pre-existing force-quit limit | FU-004 |
| User-surface, browser, and desktop-shell confidence | 50 | 94 | API-14, API-15, IMP-11 | signed release build not tried | release build |
| Durable regression coverage quality and relevance | 88 | 88 | DUR-01, IMP-13 | no durable case for output files Grok names itself; it waits for the fix's rule | a case in the removal test with the fix |

- Overall post-repository confidence: 72%
- Overall final confidence: 91%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-012 fails for Grok)
- Any final applicable category below `90%`: `Yes` — requirement proof (75), durable coverage (88)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the Grok output file; vendor layouts changing; FU-004; Windows until part 2.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run (API-07 to API-22).
- Execution mode: `Live API`, `Project Desktop Validation`, `Lifecycle`.
- Gap it addressed: repository tests replace the vendor programs, their sign-ins and their files, and run no desktop app.
  The one failure of this round was found there.
- Browser validation needed: no; no web file changed, and the tool calls show in the existing tool cards.

## Desktop Application Validation

- Approach executed: the branch's desktop app in an isolated instance (API-14, API-15). The first start of API-14 ran the
  installed app by my mistake (`isolated-app start` without `--from-worktree`), on its own private data root; it was
  stopped at once and no result of it is used.
- Web-equivalent behavior: none changed. Shell and lifecycle: API-14, API-15.
- Effect on any already-running desktop application: `None`.
- Not directly proven: the signed, packaged release build; a crash of the app itself was reused from IMP-11.

## Persisted-Data Transition Checks

Not applicable: only a new temporary folder; no stored format changed.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: none
- Upstream recipient notified: none

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | Added | DUR-01, API-19 | |
| `TEST-CATALOG.md` (group `evaluation-instances`: the e2e folder) | Updated | DUR-01 | |

- Added, updated or moved paths attached for proportional test-code review: `No` — the result is `Fail`; the test review
  follows a passing round.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers for AutoByteus and DeepSeek Harness, and vendor runtimes in containers | scripted model on loopback, invented keys | TESTING.md forbids real keys in test instances (DEC-037) | a real provider accepting the copied key |
| Codex's model | scripted model, real Codex program, test `CODEX_HOME` | this computer's Codex account is at its usage limit | the real-account turn is IMP-11's |
| Windows, WSL | the two Linux images on arm64 | no Windows PC (DEC-038) | WSL kernel, x64, Windows app |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes under `probes/api-e2e/` | Yes | kept as evidence | committed |
| Test nodes and instances | Yes | stopped by exact pid | no process of this run left (`ps`); no instance or isolated data folder left in the temporary folder |
| Isolated desktop app instances | Yes | `isolated-app stop` | data roots removed |
| Containers `autobyteus-927-api17`, `-api18`, their four volumes, images `autobyteus-927-release:arm64`, `-wsl:arm64` | Yes | removed by exact name | `docker ps -a`, volumes and images as before the run |
| Docker build cache of the two image builds (12.4 GB; none before) | Yes | left: TESTING.md allows no prune command | `docker builder prune` reclaims it |
| Chats my probes' builders and controls left in this computer's Claude, Antigravity and Grok homes | Yes | removed by exact ID with the product's own removal (8 chats); my test folders and Grok output files removed by exact name | gone. Vendors' own logs, indexes and `conversation_summaries.db` rows naming the test paths are left; vendor databases and logs are not edited |
| User's running app, its data, node containers, CLI settings | No | not touched | CLI settings files unchanged (API-10) |
| Run folders, throwaway HOMEs, build output of the two SDK packages | Yes | removed | removed; the gitignored app build in `autobyteus-web/electron-dist/` is left with the worktree |

## Preliminary Classification

- What the failing case held, delayed or scripted: the builder is scripted; nothing held or timed. It matches the plan's
  reality check.
- Classification: `Design Impact` (above). Recommended owner: Solution Designer.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-012 (not proven: API-22);
  AC-025 parts accepted (DEC-037, DEC-038) and one only the user can check (a second signed-in Grok or added Claude account).
- Evidence decisions requested: AC-025 (real key; Windows), sent 2026-12-29, decided DEC-037 and DEC-038.
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer.
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failed validation: failure-origin review)
- Notes: Carried observations, none blocking: CR-001 (the refusal gives no reason); CR-002 (the two tools missing from
  `agent_tools_mcp_server.md`); CR-003 (confirmed, not yet documented). A Grok key written by hand into the node's `.env`
  is not passed to an instance, by the design's step 3; the instance then names Grok as not signed in. Shared keys a node
  already holds stay usable for up to 24 hours after the sharing node goes off.
