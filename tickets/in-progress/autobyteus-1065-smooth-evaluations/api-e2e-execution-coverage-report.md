# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; `/implementation_engineer`, IR-002 (`SR-008`): REQ-012 / UC-012 / AC-013 added. A tool call of a
  Grok run without approval is recorded when it starts
- Prior round reviewed: 1 (`API-REV-001`, `API-REV-002`)
- Base merged since the prior round: `No`. The branch is 65 commits behind `origin/personal` (autobyteus-1028 and 1070);
  they share no file with this ticket and touch no ACP, Grok, DeepSeek or record-writing source, so nothing was merged
  or rerun for it
- Deviations from the investigation's plan: none in the cases. GK-07 is recorded here as RT-03, whose step it reruns. In
  the first GK-03 and GK-04 run my own check expected `(maker)` where the line reads `--- maker (…)`; both were rerun
- Evidence folder: `evidence/api-e2e/` in this ticket folder (the handoff message gives the absolute path and the commit)

**The user's decisions that set the scope** (2027-01-01). `DEC-007`: Claude, Codex and Gemini have to work for
evaluations, and a real evaluation on Claude Opus 5.6 with high effort proves the team. `DEC-008`, on Grok's late record:
"if we can just make up for it, then let's include that in this ticket".

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

Code tested in round 1 (ENV-1 to ENV-6): app worktree `a0a21bff85` (code `f99a05d664`, later commits add only ticket
documents) and agents repository `cb108ce`. Round 2 (ENV-7): code `a9c5fef298`, same agents commit. Mac with Apple silicon, Darwin 25.6.0, Node 22.23.1. Everything that starts a server ran
under `env -i`, with its own data folder.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `a0a21bff85` + `cb108ce` | macOS arm64 | Built server of the worktree; evaluation instances | Stand-in evaluator model on the `autobyteus` runtime |
| ENV-2 | `cb108ce` only | macOS arm64 | Installed release `1.5.24-beta.3` as an isolated instance | Stand-in model; no server change in this app |
| ENV-3 | `a0a21bff85` + `cb108ce` | macOS arm64 | Desktop app built from the worktree, isolated instance | Stand-in model |
| ENV-4 | as ENV-1 | macOS arm64 | Codex `0.180.0` (`gpt-6.1-terra`), Antigravity `1.6.7` (`gemini-4-carbon-high`), Grok `2.0.31` (`grok-4.5`), Claude Code `2.1.358` (`claude-haiku-4-5-20251001`) | Signed-in accounts; throwaway homes except Claude |
| ENV-5 | as ENV-3 | macOS arm64 | Claude Code `2.1.358`: evaluator `claude-sonnet-5`, tested agent `haiku` | The user's Claude sign-in. First E2E-03 run; not proof for this team since `DEC-007` |
| ENV-6 | `a0a21bff85` + `cb108ce`, app built again | macOS arm64 | Claude Code `2.1.358`: evaluator and both tested agents `claude-opus-5-6`, reasoning effort `high` | The user's Claude sign-in; a safeguard below the app that stops disk-wide searches |
| ENV-7 | `a9c5fef298` (head `6aabb8b89d`) + `cb108ce` | macOS arm64 | Built server of the worktree; real Grok CLI `2.0.31`, `grok-4.7`, with a protocol recorder in front of it | The user's Grok sign-in (path only), throwaway `HOME` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | build | typecheck, build | IMP-01, IMP-02, IMP-20 | | Pass | | | Reused: only documents changed since |
| R-02 | AC-001 to AC-004, AC-011 | unit, integration, architecture | IMP-03 | | Pass | | | Reused: same code |
| R-03 | AC-001 to AC-004, AC-011 | built-server E2E | IMP-04 to IMP-08 | | Pass | | | Reused: same code |
| R-04 | preserved (`updates`) | E2E, unit | IMP-15 | | Pass | | | Reused: same code |
| R-05 | gates | catalog, licensing, hygiene, cycles, secrets | IMP-10, 12, 13, 21, 22, 23 | | Pass | | | Reused; catalog, hygiene and secrets run again after the evidence commit |
| R-06 | AC-001, AC-002, AC-005 to AC-009, AC-012, QR-001 | built server + both scripts | IMP-14 (47 checks) | | Pass | | | Reused: same code and scripts |
| R-07 | AC-006 to AC-009, AC-012 on Claude | both parts, real Claude Haiku | IMP-17 (21 checks) | | Pass | | | Reused: same |
| API-01 | UC-004; AC-006 | script's model names against a stub list shaped like Claude's | `node evidence/api-e2e/probes/model-names.mjs <skill scripts>` | ENV-1 | Pass | `API-01-model-names.txt` | `PASS --model claude-opus-5-5[1m] is sent as opus[1m]`; `all checks passed` | |
| E2E-01 | DEC-004; AC-005, AC-007, AC-009, AC-012 | new skill on the released app | `probes/released-app.mjs` | ENV-2 | Pass | `E2E-01-released-app.txt` | `all checks passed`; the refusal line `it has no 'agents' or 'agent-teams' folder`; `PASS say --to /helper: the member answers, with its own journal` | The skill's two fallbacks work: empty `agents/` folder, answer written into a file |
| E2E-02 | UC-001, UC-007; AC-001 to AC-004, QR-002 | Settings page, Orgs page, start tool, script, stop on the packaged app | `probes/packaged-app.mjs` | ENV-3 | Pass | `E2E-02-packaged-app.txt`, `E2E-02-settings-import.png`, `E2E-02-org-answer.png` | `all checks passed`; `"appVersion": "1.5.24-beta.3"`; screenshot: `writing-package` listed; screenshot: the Org's `writer` answers | The answer the model receives leaves out empty lists (`agents`, `teams`); the file has them; every other key is equal. The Settings row counts 0 for an Org-only package (FU-001) |
| E2E-03 | UC-003; AC-010, AC-005, AC-007, AC-009, AC-012 | a real evaluator with the new skill on Opus 5.6 high, old text against new | `probes/evaluation-run.mjs` with `E2E-03-opus-request.md` | ENV-6 | Pass | `E2E-03-opus-evaluator-transcript.txt`, `E2E-03-opus-measures.txt`, `E2E-03-opus-model-and-safeguard.txt`, `E2E-03-opus-evaluation-report.md`, `E2E-03-opus-criteria.md`, `E2E-03-opus-old-release-notes.md`, `E2E-03-opus-new-release-notes.md` | Transcript call 9: `run --instance ... --instance ... --model claude-opus-5-6 --settings '{"reasoning_effort":"high"}'`; scan `11 records, 4 tool calls, 0 findings` and `9 records, 3 tool calls, 0 findings`; measures `(0.8 s after that answer)`, `functions or script files written: 0`; `--effort high --model opus`, no `KILLED` line; report `` `Better` `` | See below this table |
| RT-01 | UC-005; AC-005 to AC-009, AC-012, QR-001 | Codex records and model list | `probes/run-runtime.sh RT-01 codex_app_server gpt-6.1-terra basic,busy` | ENV-4 | Pass | `RT-01-codex.txt` | `all checks passed`; `at most 3 s after the turn ended  [0.7 s]` | |
| RT-02 | as RT-01 | Antigravity | `... RT-02 antigravity_cli flash basic,busy` and `... command` | ENV-4 | Pass | `RT-02-antigravity.txt`, `RT-02-antigravity-command.txt` | command file: `exit 3 names the command and since when`, `all checks passed` | The one `FAIL` in the first file is my timing: the 0.3 min wait ended before the runtime had recorded the call. The second file runs that step with a 100 s command |
| RT-03 | UC-005, UC-012; AC-008, REQ-007 on Grok | round 1's failing step on a real evaluation instance | `probes/run-runtime.sh GK-07 grok_build '^grok-4\.7$' command` | ENV-7 | Pass (round 2; `Fail` in round 1) | `RT-03-round2-grok-instance.txt`; round 1: `RT-03-grok-command.txt`, `RT-03-grok-cli-updates.txt`, `RT-03-grok.txt` | `works: run_bash "sleep 100 && echo LONG606D1A" since 13:08:48 (1 min)`; `115.21 s  tool_result run_bash` after `15.11 s  tool_call run_bash` | Its one `FAIL` line is the scan finding of FU-003 (Grok reads a bundled skill of its own; withdrawn), outside AC-008 and AC-013 |
| RT-04 | AC-007, UC-009 | Claude: message while working, background command, delegation | `... RT-04 claude_agent_sdk haiku background,busy,delegate` | ENV-4 | Pass | `RT-04-claude.txt` | `the command waits for the background work ... "BACK0C4F7A"`; `ends after the delegate's result reached the agent` | One `FAIL` line is an over-strict check of mine: `say` printed the agent's last message, a remark its own monitor caused after the asked answer (`NEWEST...` at 37 s in the records, last message at 45 s). No earlier answer was printed |
| E2E-04 | preserved (BS-L1) | refusal text over a real private repository | gated E2E with the test vault | | Not Tested | | | The test sharing node cannot be started here. The sentence is asserted exactly by a unit test and was seen against real GitHub (IMP-14) |
| R-08 | AC-011, AC-013 | typecheck, build, the three runtime groups, delegation, DeepSeek, conversation order, real Grok CLIs with a local model, gates | IMP-25, 26, 31, 32 (DeepSeek part), 33, 34, 35, 42 to 46 | ENV-7's code | Pass | `evidence/IMP-25-26-typecheck-build.txt`, `evidence/IMP-31-39-tests.txt`, `evidence/IMP-42-46-gates.txt` | `73 passed \| 11 skipped`; `60 passed (60)`; `34 passed (34)`; `85 passed (85)`; `Repository artifact hygiene check passed.` | Reused: run on `a9c5fef298`; the gates on `739159eeb6`, which differs from the head in ticket documents only |
| GK-01 | AC-013 (DeepSeek unchanged, same arguments, one result) | converter before and after, 14 streams, 1235 messages | `node evidence/api-e2e/probes/converter-diff.mjs <superrepo> 5a0f0c5eb5` | ENV-7 | Pass | `GK-01-converter-diff.txt` | `DeepSeek profile and Grok with approval: identical on every stream`; `8 of 10 started calls earlier`; `all checks passed` | Same events and payloads for Grok without approval; only starts move earlier, none later |
| GK-02 | UC-012; AC-013, AC-008 | agent, silent 25 s command | `probes/run-grok-start.sh agent,team,org` | ENV-7 | Pass | `GK-02-04-grok-live.txt` | `recorded at most 1 s after Grok announced the call  [0.00 s]`; `[25.1 s before the result]`; `wait --minutes 0 names the agent's command` | |
| GK-03 | UC-012; AC-013 | Team member; AutoByteus tool call | `... team,org` (rerun) | ENV-7 | Pass | `GK-03-04-grok-live-rerun.txt`, `GK-02-04-grok-live.txt` | `wait --minutes 0 names maker's command`; `AutoByteus tool call: one call record and one result record  [1 and 1]` | The 2 `FAIL` lines of the first file are my check's pattern; the lines beside them name the command |
| GK-04 | UC-012; AC-013 | Org member | as GK-03 | ENV-7 | Pass | as GK-03 | `wait --minutes 0 names writer's command`; `[25.1 s before the result]` | |
| GK-05 | UC-012; AC-013 | a failing command; Stop during a silent command | `probes/run-grok-start.sh fail,stop,approval` | ENV-7 | Pass | `GK-05-06-grok-live.txt` | `failing command: one call record and one result record  [1 and 1]`; `frames of the call: TOOL_EXECUTION_STARTED, TOOL_EXECUTION_INTERRUPTED` | Grok reports `exit 7` as a completed call with `Exit code: 7` |
| GK-06 | UC-012 preserved; AC-013 | approval mode: one call approved, one denied | as GK-05 | ENV-7 | Pass | `GK-05-06-grok-live.txt` | `while it waits, nothing is marked started  [TOOL_APPROVAL_REQUESTED]`; `started only after the approval, once`; `never marked started, denied once` | `records while it waits: tool_call`: see below |

**E2E-03 in detail (Opus 5.6, high).** The request is the first run's, except the model the tested agent runs on. The
evaluator typed no answer file (it copied the two with `cp`, as the skill says) and wrote no script file or shell
function. One short inline Python snippet copied each tested agent's last message from its records into `answer.md`,
which the skill asks it to keep. Its marker file names two folders, the criteria's and the texts', as `SKILL.md` section
5 asks; the instances' own paths come from the answer files. One `run` command ran both texts at once and returned 0.8 s
after the later answer. It wrote the criteria before the run, read both Work Journals, saved outputs and records, scanned
before stopping, stopped both instances and checked nothing was left. Its verdict is `Better` for the grouping; it says
plainly that the second half of the change made no difference and that one run each does not show reliability. Three
commands handle the instances, 2,046 characters. The whole run took 91 s. I sent nothing after the request.

**The first run** (Sonnet 5 evaluator, Haiku tested agent, ENV-5, files `E2E-03-*` without `opus`) met the same points
with one intervention: that evaluator searched the whole disk for its skill's scripts, which opened a macOS permission
prompt (FU-002). It is kept as the record of FU-002, not as proof that the team works.

**AC-013, clause by clause.** Record at most 1 s after Grok's announcement: 0.00 to 0.01 s for an agent, a Team member,
an Org member, an AutoByteus tool call, a failing and a stopped command. While the command runs: 25.1 s before the
result. The arguments it has today: GK-01 (same payloads), and the command is in every live record. `wait --minutes 0`
names it: GK-02 to GK-04. One result, at the end: every case. With approval: nothing is marked started before the
approval (GK-06). Denied, failed, interrupted: GK-05, GK-06. DeepSeek unchanged: only the Grok profile sets the field,
GK-01, and the reused DeepSeek tests.

Two things to read with it:

- **In approval mode the call's record is written when Grok asks**, before the answer. That is what the record writer does
  for every runtime, and the same as before this change (GK-01: identical events with approval). Nothing marks the call
  started until it is approved. I read "not recorded as running" in that sense.
- **The Work Journal file is written when a turn ends**, on every runtime (`work-journal-run-updater.ts`). While a command
  runs, the raw records and `wait` have it; the journal's line then carries the time the call started, not the time it
  ended.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Note |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | R-02, R-03, E2E-02 | Proven | 0600, equals the answer (empty lists aside), gone after the stop |
| AC-002 | Yes | R-02, R-06, R-07, E2E-02 | Proven | Release on the packaged app, absent from source. A Docker node was not run |
| AC-003 | Yes | R-03, E2E-02 | Proven | Org-only starts, lists `orgs`, its Org answers; a folder with no package folder is refused and nothing is made |
| AC-004 | Yes | E2E-02 | Proven | Imported through Settings, listed, started from the Orgs page |
| AC-005 | Yes | R-06, E2E-03 | Proven | |
| AC-006 | Yes | API-01, R-06, R-07 | Proven | |
| AC-007 | Yes | R-06, R-07, RT-01, RT-02, RT-03, RT-04, E2E-03 | Proven | Within 3 s in every run; the largest value my own cases measured is 1.2 s |
| AC-008 | Yes | R-06, R-07, RT-01, RT-02, RT-03, RT-04, GK-02 to GK-04 | Proven | On Claude, Codex, Antigravity, `autobyteus`, and since round 2 on Grok without approval. DeepSeek was not run live (not required) |
| AC-009 | Yes | R-06, RT-01 to RT-04, E2E-01, E2E-03 | Proven | Observation: a Grok agent reading its runtime's bundled skill gives one finding in an otherwise clean run (FU-003) |
| AC-010 | Yes | E2E-03 | Proven | On Claude Opus 5.6, high (`DEC-007`), without intervention |
| AC-011 | Yes | R-02 to R-04 | Proven | No change in the path that creates a run in the app (diff) |
| AC-012 | Yes | R-06, RT-01 to RT-03, E2E-01, E2E-03 | Proven | |
| AC-013 | Yes | R-08, GK-01 to GK-06, RT-03 | Proven | Clause by clause above |

QR-001 (at most 3 s): measured, met. QR-002 (no key in the file, owner-only): E2E-02, met.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | 13 of 13 criteria proven on what they require | A Docker node's `appVersion` | A Docker node run |
| Changed-boundary execution directness | 90% | 95% | Real Grok through the built server; E2E-01 to E2E-03, RT-01 to RT-04 | None material | |
| Cross-boundary integration realism and mock gap | 90% | 95% | Four real runtimes, real app, real evaluator | DeepSeek not run live (unchanged by construction) | A DeepSeek run with a key |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | Signed-in accounts, the user's model and effort, packaged and released app | Linux, Windows, Intel Mac not run | A run there |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | Fail, Stop, deny, approval, refusals, failed turn, background and delegation | A refusal by Grok's own rules or hooks (SD-01) | |
| User-surface, browser, and desktop-shell confidence | 75% | 90% | Settings and Orgs pages; the stream events the Grok card is drawn from | The Grok card was not looked at in the window (no web code changed) | An app run with Grok |
| Durable regression coverage quality and relevance | 90% | 90% | Unit tests of the start rule; server unit and built-server E2E of the ticket | The two skill scripts have no test runner in their repository | A test runner there, outside this ticket |

- Overall post-repository confidence: 86% (round 2, with implementation's reused checks)
- Overall final confidence: 94% (round 1: 86% in `API-REV-001`, 94% in `API-REV-002`)
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94%). The gaps are the scripts' missing durable test, which no run
  can close, and the card not looked at in the window, which alone would not reach 95%
- Confidence-limiting residual risks: Grok's message order can change with a later CLI; a refusal by Grok's own rules or
  hooks without asking is unchecked

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation` (isolated instances), `Live API`, `CLI`
- Gap addressed: the packaged and the released app, four real runtimes beside the stand-in, and a real evaluation on
  Claude Opus 5.6 with high effort. Round 2: real Grok for an agent, a Team member, an Org member, Stop and approval
- Browser validation: not needed; no web code changed, and the two pages were exercised in the desktop app

## Desktop Application Validation

- Approach: isolated instances of the installed release (E2E-01) and of a build of the worktree (E2E-02, E2E-03), each
  with its own data folder and ports
- Web-equivalent behavior: E2E-02 (Settings import, Orgs page, Org run). Shell: E2E-02 (`appVersion`, scripts under the
  app's own Node), E2E-01 (released app)
- Effect on any already-running desktop application: none on its data or processes. One macOS permission prompt was
  raised at 11:31:58, attributed to the installed AutoByteus, by the disk search in the first E2E-03 run (FU-002). It was
  not answered by this test. The Opus run raised none (the system log query that finds the first one finds nothing for
  11:54 to 11:58)
- Behavior not directly proven: a Docker node, Linux, Windows

Platforms: macOS Apple silicon — run. macOS Intel — not checked. Windows — not checked. Linux x64 and ARM — not
checked. Server Docker — not checked. Round 2's Grok change was run on macOS Apple silicon only; it rests on the order
of the Grok CLI's messages, which I did not observe elsewhere.

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or tolerated by the design: `No`
- Compatibility-only behavior observed: `No`
- Durable coverage for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why The Real One Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Evaluator's and tested agents' model (E2E-01, E2E-02, R-06) | Local OpenAI-compatible stand-in | Deterministic, no paid calls | Real runtimes are covered by RT-01 to RT-04 and E2E-03 |
| Instance API for model names (API-01) | Stub instance | The list shape needs two names for one model | IMP-17 ran the real Claude list |
| Evaluator in RT-01 to RT-04 and RT-03's rerun | Stand-in model that only starts the instance | The tested agent and the scripts are what is measured | E2E-03 covers a real evaluator |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated desktop instances (6 starts) | Yes | `isolated-app stop` | Stopped; their data roots are gone |
| Evaluation instances | Yes | Stopped by their tool or by the test node | No `autobyteus-evaluation-*` folder left |
| Temporary test roots, throwaway CLI homes, test nodes, stand-in server | Yes | Removed or stopped by the drivers | None left |
| Two whole-disk searches of the first E2E-03 evaluator | Yes | Stopped by process ID | Gone |
| Safeguard and watcher of the Opus run | Yes | Ended with the app; watcher stopped | None left |
| Opus run: scratch folder `/private/tmp/e2e1065opus`, Claude's temporary folder for it, the rebuilt `electron-dist` | Yes | Removed after the evidence was copied | Done |
| Scratch folder `/private/tmp/e2e1065`, Claude's temporary folder for it | Yes | Removed after the evidence was copied | Done |
| Desktop build output `autobyteus-web/electron-dist` (2.0 GB) | Yes | Removed | Done |
| Stale record of my autobyteus-1050 app instance (`iso-56568-a2e0`, no data left) | Yes | `isolated-app stop` | Removed |
| Conversations Claude Code keeps under `~/.claude/projects` (RT-04 and both E2E-03 runs: seven folders, named after `/private/tmp/e2e1065/eval/work`, `/private/tmp/e2e1065opus/eval/work` and instances `ei-89b8c0eb53`, `ei-7304b8ba97`, `ei-e1419bbe85`, `ei-a5f8fa49cc`, `ei-c4d9cd1960`) | Yes | Left in the user's history | Disclosed |
| Round 2: test servers, evaluation instance, throwaway Grok homes, stand-in model | Yes | Stopped and removed by the drivers | None left |
| Round 2: three test runtime folders `autobyteus-server-ts/tests/.tmp/gk-1065-*` (my probe did not wait for their removal) | Yes | Removed by hand; the probe now waits | Gone |
| Round 2: for GK-01, a temporary copy of the earlier converter in the server's `dist` | Yes | Removed by the probe | Gone |
| Round 2: ten short invented prompts to xAI on the user's Grok sign-in | Yes | Sessions lay under the throwaway homes | No session folder of these runs in `~/.grok` |
| Probes and evidence | Yes | Kept in `evidence/api-e2e/` | |

## The Grok Gap Of Round 1 (Closed In Round 2)

Round 1 (RT-03) found that Grok's tool call was recorded only when the command ended, so `wait` could not name it: Grok
announces a call without a status and sends `in_progress` only with output, and the shared converter rightly reads no
status as not started. IR-002 starts such a call at Grok's second message, for runs without approval only. In approval
mode a call Grok does not ask about is still recorded at its first output or end: `DEC-008` keeps that, because until
Grok asks, such a call cannot be told from one it is about to ask about.

## Latest Authoritative Result

- Result: **`Pass`**
- Criteria not proven: none
- Evidence decisions requested: none
- Preliminary classification and recommended owner: none
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: follow-ups FU-001 and FU-002 stand; FU-003 is withdrawn; FU-004 was taken into the ticket (REQ-012). The runtime
  command checks of round 1 (RT-01, RT-02, RT-04, R-07) ran on smaller models; they test what AutoByteus records, not
  what a model can do.
