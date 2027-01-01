# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/implementation_engineer`, IR-001 ready for API/E2E
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` moved to `3892730627` (autobyteus-1070) during the round;
  it shares no file with this ticket, so nothing was merged or rerun
- Deviations from the investigation's plan: none in the cases. In E2E-03 the test intervened once (see its Notes)
- Evidence folder: `evidence/api-e2e/` in this ticket folder (the handoff message gives the absolute path and the commit)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery` (not reached: this round fails)
- Proportional test-code review decision: `Not Applicable` (the result is `Fail`; no durable test was changed)

## Tested Builds And Environments

Code tested in every case: app worktree `a0a21bff85` (code `f99a05d664`, later commits add only ticket documents) and
agents repository `cb108ce`. Mac with Apple silicon, Darwin 25.6.0, Node 22.23.1. Everything that starts a server ran
under `env -i`, with its own data folder.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `a0a21bff85` + `cb108ce` | macOS arm64 | Built server of the worktree; evaluation instances | Stand-in evaluator model on the `autobyteus` runtime |
| ENV-2 | `cb108ce` only | macOS arm64 | Installed release `1.5.24-beta.3` as an isolated instance | Stand-in model; no server change in this app |
| ENV-3 | `a0a21bff85` + `cb108ce` | macOS arm64 | Desktop app built from the worktree, isolated instance | Stand-in model |
| ENV-4 | as ENV-1 | macOS arm64 | Codex `0.180.0` (`gpt-6.1-terra`), Antigravity `1.6.7` (`gemini-4-carbon-high`), Grok `2.0.31` (`grok-4.5`), Claude Code `2.1.358` (`claude-haiku-4-5-20251001`) | Signed-in accounts; throwaway homes except Claude |
| ENV-5 | as ENV-3 | macOS arm64 | Claude Code `2.1.358`: evaluator `claude-sonnet-5`, tested agent `haiku` | The user's Claude sign-in |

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
| E2E-03 | UC-003; AC-010, AC-005, AC-007, AC-009, AC-012 | a real evaluator with the new skill, old text against new | `probes/evaluation-run.mjs` with `E2E-03-request.md` | ENV-5 | Pass | `E2E-03-evaluator-transcript.txt`, `E2E-03-measures.txt`, `E2E-03-evaluation-report.md`, `E2E-03-criteria.md`, `E2E-03-old-release-notes.md`, `E2E-03-new-release-notes.md` | Transcript call 24: `run --instance answer-old.json --instance answer-new.json`; `functions or script files written: 0`; scan `7 records, 2 tool calls, 0 findings`; report `**Better.**` | See below this table |
| RT-01 | UC-005; AC-005 to AC-009, AC-012, QR-001 | Codex records and model list | `probes/run-runtime.sh RT-01 codex_app_server gpt-6.1-terra basic,busy` | ENV-4 | Pass | `RT-01-codex.txt` | `all checks passed`; `at most 3 s after the turn ended  [0.7 s]` | |
| RT-02 | as RT-01 | Antigravity | `... RT-02 antigravity_cli flash basic,busy` and `... command` | ENV-4 | Pass | `RT-02-antigravity.txt`, `RT-02-antigravity-command.txt` | command file: `exit 3 names the command and since when`, `all checks passed` | The one `FAIL` in the first file is my timing: the 0.3 min wait ended before the runtime had recorded the call. The second file runs that step with a 100 s command |
| **RT-03** | UC-005; **AC-008**, REQ-007 (and AC-005 to AC-007, AC-009, AC-012) | Grok | `... RT-03 grok_build 'fast\|mini\|4' basic,busy` and `... '^grok-4\.5$' command`; cause: `probes/grok-tool-updates.mjs` | ENV-4 | **Fail** | `RT-03-grok-command.txt`, `RT-03-grok-cli-updates.txt`, `RT-03-grok.txt` | `works: no tool call open, last record since 11:09:34 (1 min)`; `113.32 s  tool_call run_bash`; `63.56 s  tool_call_update  status=in_progress`; `64.0 s  tool_call run_bash` | Only AC-008 fails. The line `tool call recorded 13.2 s after the start` is Grok's earlier `read_file` of its own skill, not the command. The second `FAIL` there is the scan finding of FU-003 |
| RT-04 | AC-007, UC-009 | Claude: message while working, background command, delegation | `... RT-04 claude_agent_sdk haiku background,busy,delegate` | ENV-4 | Pass | `RT-04-claude.txt` | `the command waits for the background work ... "BACK0C4F7A"`; `ends after the delegate's result reached the agent` | One `FAIL` line is an over-strict check of mine: `say` printed the agent's last message, a remark its own monitor caused after the asked answer (`NEWEST...` at 37 s in the records, last message at 45 s). No earlier answer was printed |
| E2E-04 | preserved (BS-L1) | refusal text over a real private repository | gated E2E with the test vault | | Not Tested | | | The test sharing node cannot be started here. The sentence is asserted exactly by a unit test and was seen against real GitHub (IMP-14) |

**E2E-03 in detail.** The evaluator wrote no answer into a file (it copied the two `answerFile`s, as the skill says),
no helper script or function, and no list of instance folders: its only marker was the criteria folder,
`--marker-file <(echo ".../criteria")`. One `run` command did both texts at once and returned 0.4 s after the later
answer. Its verdict has criteria written before the runs, both outputs and replies, both scans and the report. The five
commands that handle the instances total 3,571 characters, much of it long temporary paths; the 18 earlier evaluations
had a median of 4,700 but averaged five tested runs, so the sizes are not directly comparable. It judged from the
workspace files and did not open a Work Journal.

Intervention: the evaluator searched the whole disk for its skill's scripts, because the skill folder in its workspace
is a link that `find` does not follow. I stopped the two searches and sent one message, as its user: do not search the
whole disk, follow the link. The intervention concerns finding the scripts, not how the evaluator then operated them
(FU-002).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Note |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | R-02, R-03, E2E-02 | Proven | 0600, equals the answer (empty lists aside), gone after the stop |
| AC-002 | Yes | R-02, R-06, R-07, E2E-02 | Proven | Release on the packaged app, absent from source. A Docker node was not run |
| AC-003 | Yes | R-03, E2E-02 | Proven | Org-only starts, lists `orgs`, its Org answers; a folder with no package folder is refused and nothing is made |
| AC-004 | Yes | E2E-02 | Proven | Imported through Settings, listed, started from the Orgs page |
| AC-005 | Yes | R-06, E2E-03 | Proven | |
| AC-006 | Yes | API-01, R-06, R-07 | Proven | |
| AC-007 | Yes | R-06, R-07, RT-01, RT-02, RT-03, RT-04, E2E-03 | Proven | Within 3 s in every run; the largest value my own cases measured is 1.2 s |
| AC-008 | Yes | R-06, R-07, RT-01, RT-02, RT-04; **RT-03** | **Not Proven** | Proven on the `autobyteus`, Claude, Codex and Antigravity runtimes. **Fails on Grok**: no command and no start time while it runs. DeepSeek, which shares Grok's record path, was not checked |
| AC-009 | Yes | R-06, RT-01 to RT-04, E2E-01, E2E-03 | Proven | Observation: a Grok agent reading its runtime's bundled skill gives one finding in an otherwise clean run (FU-003) |
| AC-010 | Yes | E2E-03 | Proven | One intervention, recorded above |
| AC-011 | Yes | R-02 to R-04 | Proven | No change in the path that creates a run in the app (diff) |
| AC-012 | Yes | R-06, RT-01 to RT-03, E2E-01, E2E-03 | Proven | |

QR-001 (at most 3 s): measured, met. QR-002 (no key in the file, owner-only): E2E-02, met.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 50% | 11 of 12 criteria proven | AC-008 fails on Grok | The fix, then RT-03 again |
| Changed-boundary execution directness | 85% | 95% | E2E-01 to E2E-03, RT-01 to RT-04 | DeepSeek | A DeepSeek run with a vault key |
| Cross-boundary integration realism and mock gap | 75% | 90% | Five runtimes, real app, real evaluator | DeepSeek; a Docker node | as above |
| Environment, configuration, identity, and fixture fidelity | 70% | 95% | Packaged app, released app, signed-in accounts | Linux, Windows, Intel Mac not run | A run there |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 90% | Refusals, unknown names, failed turn, stop, background and delegation | AC-008 on DeepSeek | as above |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | Settings and Orgs pages, scripts under the app's Node | None material | |
| Durable regression coverage quality and relevance | 85% | 85% | Server unit and built-server E2E of the ticket | The two scripts have no test runner; no durable test holds when a Grok call is recorded | A test of the record's time with the fix |

- Overall post-repository confidence: 75%
- Overall final confidence: 86%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `No` (AC-008)
- Any final applicable category below `90%`: `Yes` — requirement proof (50%), durable coverage (85%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: AC-008 on Grok (failing) and DeepSeek (unknown)

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation` (isolated instances), `Live API`, `CLI`
- Gap addressed: the packaged and the released app, four real runtimes beside the stand-in, and a real evaluation
- Browser validation: not needed; no web code changed, and the two pages were exercised in the desktop app

## Desktop Application Validation

- Approach: isolated instances of the installed release (E2E-01) and of a build of the worktree (E2E-02, E2E-03), each
  with its own data folder and ports
- Web-equivalent behavior: E2E-02 (Settings import, Orgs page, Org run). Shell: E2E-02 (`appVersion`, scripts under the
  app's own Node), E2E-01 (released app)
- Effect on any already-running desktop application: none on its data or processes. One macOS permission prompt was
  raised at 11:31:58, attributed to the installed AutoByteus, by the disk search in E2E-03 (FU-002). It was not
  answered by this test
- Behavior not directly proven: a Docker node, Linux, Windows

Platforms: macOS Apple silicon — run. macOS Intel — not checked. Windows — not checked. Linux x64 and ARM — not
checked. Server Docker — not checked.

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
| Evaluator in RT-01 to RT-04 | Stand-in model that only starts the instance | The tested agent and the scripts are what is measured | E2E-03 covers a real evaluator |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated desktop instances (5 starts) | Yes | `isolated-app stop` | Stopped; their data roots are gone |
| Evaluation instances | Yes | Stopped by their tool or by the test node | No `autobyteus-evaluation-*` folder left |
| Temporary test roots, throwaway CLI homes, test nodes, stand-in server | Yes | Removed or stopped by the drivers | None left |
| Two whole-disk searches of the E2E-03 evaluator | Yes | Stopped by process ID | Gone |
| Scratch folder `/private/tmp/e2e1065`, Claude's temporary folder for it | Yes | Removed after the evidence was copied | Done |
| Desktop build output `autobyteus-web/electron-dist` (2.0 GB) | Yes | Removed | Done |
| Stale record of my autobyteus-1050 app instance (`iso-56568-a2e0`, no data left) | Yes | `isolated-app stop` | Removed |
| Conversations Claude Code keeps under `~/.claude/projects` (RT-04 and E2E-03: four folders, named after `/private/tmp/e2e1065/eval/work` and instances `ei-89b8c0eb53`, `ei-7304b8ba97`, `ei-e1419bbe85`) | Yes | Left in the user's history | Disclosed |
| Probes and evidence | Yes | Kept in `evidence/api-e2e/` | |

## Preliminary Classification (On `Fail`)

- What the failing case held or scripted: RT-03 used a stand-in evaluator only to start the instance. The tested agent
  was real Grok with the real scripts. The command was `sleep 100`, so that it still ran when the 1.5 minute wait ended.
  It follows UC-005 as written.
- Expected (AC-008): `wait` with a short time while a command runs prints the command and its start time.
- Observed: `works: no tool call open, last record since 11:09:34 (1 min)`.
- Cause: the Grok CLI announces a call with no status and sends `in_progress` only at the end (60 s command: announced
  at 3.50 s, `in_progress` at 63.56 s, `completed` at 63.57 s). The server's
  `autobyteus-server-ts/src/agent-execution/backends/acp/events/acp-session-update-converter.ts` (`applyToolCall`)
  starts the call's lifecycle only on `in_progress`, `completed` or `failed`, so the `tool_call` record is written when
  the command is over. The design took the record to be written at the tool's start (E-14). The converter is not
  changed by this ticket.
- Classification: **`Design Impact`**. The script reads what the design names; on Grok, and possibly DeepSeek, the
  record is not there yet. The choice (record the call when it is announced, have the script say it from another source,
  or narrow AC-008 for these runtimes) is a design and requirement decision.
- Also affected if so: the same late record reaches any other reader of the run records of these runtimes; not checked.

## Latest Authoritative Result

- Result: **`Fail`**
- Criteria not proven: AC-008 (fails on Grok)
- Evidence decisions requested: none
- Preliminary classification and recommended owner: `Design Impact`; Solution Designer, after failure-origin review
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: everything else passed. Follow-ups FU-002 and FU-003 were added to `follow-ups.md`.
