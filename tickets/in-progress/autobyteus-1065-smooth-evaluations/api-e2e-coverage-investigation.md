# API/E2E Coverage Investigation

## Investigation Meta

All paths below are in this ticket folder unless they start with `/` or `<`.

- Requirements Doc: `requirements-doc.md` (approved; SR-001 with REQ-011 of SR-004, `DEC-007` of SR-006, REQ-012 of SR-008)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-008)
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001; IR-002 in round 2)
- Code Review Report: `code-review-report.md` (failure-origin review of round 1)
- Code Review Revision Record: `code-review-revision-record.md`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: `/implementation_engineer`, IR-002 (SR-008) ready for API/E2E: REQ-012 / UC-012 / AC-013 added (direct route,
  `Medium` + `Low`). Round 1's trigger was IR-001
- Prior Investigation Reviewed: this file, round 1
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

An evaluator tests an agent package with the start tool, one command, one scan and the stop, without handwork
(AC-001 to AC-012, QR-001, QR-002). Two repositories:

- **App** (this worktree, code `f99a05d664`, base `f3b0b19827`): the start's answer also lies in `answer.json`
  (0600), with `answerFile`, `appVersion`, `agentPackages`, `orgs`; an instance takes a package by the import's
  rule, which now counts `agent-orgs/`.
- **Skill** (`<agents repository worktree>`,
  `cb108ce`): `instance.mjs` rewritten, `scan-transcript.mjs` takes the answer files, `SKILL.md` sections 3 to 5.

A requirement beside the criteria: the skill must work with the app the user has now (requirements, "independent
of an app release"; DEC-004). The installed app on this computer is 1.5.24-beta.3, which has none of this change.

`origin/personal` is one documentation commit ahead (`c73c82f468`); no merge is needed for validation.

**Since 2027-01-01 (SR-006, DEC-007), the user's decision.** Claude, Codex and Gemini (Antigravity) are the runtimes that
have to work; Grok and DeepSeek are not. A real test of agent package creation or evaluation runs on Claude Opus 5.6 with
high effort, and when it passes the requirement is fulfilled. No software change follows: app `a0a21bff85` and skill
`cb108ce` are final unless the evaluation finds something.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-011.
- Real-use scenarios added from the implemented behavior: E2E-01 (new skill on the released app), RT-04 (a tested
  agent's background command; a further message while it still works; an agent that delegates).
- Scenarios that fit no listed use case: none.
- Rejected by the designer, not tested: a person in the app starting a run with an unlisted model name; several
  jobs at once in one instance.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 start answer also as a file | Changed | REQ-001, REQ-002 | Proof on a built server and on a packaged app |
| UC-002 package with only Agent Orgs | New | REQ-003 | Built server; Org run |
| UC-003 one command, several instances | New | REQ-004, REQ-005 | Both parts joined, live |
| UC-004 full model names | New | REQ-005 | Per runtime that has its own list |
| UC-005 wait, what still runs, run details | Changed | REQ-006, REQ-007, REQ-011 | Per runtime: the finish rule reads each runtime's records |
| UC-006 scan with all tests' files | Changed | REQ-008, REQ-009 | Clean runs and a run that read a foreign folder |
| UC-007 Settings imports an Org-only package | Changed | REQ-003 | API and the app's Settings page |
| UC-008 further tests without a sandbox | Changed (skill text) | SR-005 | Read the text; no code |
| UC-009 Team, Org, delegating agent keep 30 s | Passing through (new code guards it) | REQ-006 | Team, Org and a delegating agent |
| UC-010 stop removes everything | Passing through | | Built server |
| UC-011 creating a run in the app reads no model list | Passing through | | No change in that path (diff) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Answer file, package rule, Org listing | Unit, built-server E2E | Version from a packaged app | Isolated desktop instance |
| API / transport / contract | Yes | Tool answer fields; no new server API | Unit, E2E | None beyond the above | — |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | Yes (no web code) | Settings import of an Org-only package | API test | The page itself | Isolated desktop instance |
| Authentication / session / permissions | Yes | `answer.json` mode and content | Unit, E2E | Content with real keys on the node | Live run |
| Desktop renderer | No | — | — | — | — |
| Desktop shell / Electron | Yes (indirect) | Scripts run with the packaged app's own Node (`nodeJsProgram`) | None | Script under Electron's Node | Isolated desktop instance |
| Process / lifecycle | Yes | Script follows runs to their end | Join with stand-in and Claude (implementation) | Codex, Antigravity, Grok record order; background work; delegation | Live runtimes |
| Persisted-data transition | No | Files live in the instance's folder | — | — | — |
| External integration | Yes | Real runtimes' records and model lists | Claude only | Other runtimes | Live runtimes |

## Project Execution Discovery

- Worktree: `<this worktree>`
- Stack: TypeScript pnpm workspace (server, Nuxt/Electron desktop); agents repository: Markdown and two Node scripts
- Testing guideline: `TESTING.md` at the root (read); the agents repository has `AGENTS.md` and no test runner
- Conflicting or unclear instructions: the guideline's test sharing node cannot be started (its start script names a
  removed worktree)
- Changed build-input paths: none (`git diff --name-only f3b0b19827...HEAD` has no manifest, lockfile, tsconfig,
  workflow, Prisma or contract path), so no fresh-start build case
- Required secrets: test vault `No`; signed-in Claude, Codex, Antigravity, Grok `Yes`

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Test strategy | `env -i` for anything that starts a server; test-owned homes for CLI settings; one heavy run at a time; isolated desktop instance of a worktree build; evidence is public |
| `TEST-CATALOG.md` | Groups | Group pick below |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | Built test node | `startBuiltTestServer`, owner credential |
| `docs/isolated-app-instances.md` | Desktop instance | `pnpm isolated-app start --build` |
| agents repository `AGENTS.md` | Repository rule | Change only that repository |

| Component / Dependency | Start | Readiness | Stop / Cleanup |
| --- | --- | --- | --- |
| Built test node | `startBuiltTestServer` (built `dist/` of this worktree, code unchanged since the build) | health by the helper | `stop()`, `removeOwnedTestRuntime` |
| Evaluation instances | the `start_evaluation_instance` tool | the tool's answer | `stop_evaluation_instance` |
| Isolated desktop instance | `pnpm isolated-app start` | `instanceId`, `controlPort` | `pnpm isolated-app stop` |
| Runtimes | Claude with the real HOME; Codex with a throwaway `CODEX_HOME` and a link to `auth.json`; Antigravity with a throwaway HOME and a copy of its token; Grok with a throwaway HOME and `GROK_AUTH_PATH` | first answer | homes removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected`. `answer.json` and `test-run.json` go with the instance's folder.

## Independent Group Pick

Written from `TEST-CATALOG.md`, the requirements, the design spec and the source diff `f3b0b19827..a0a21bff85`,
before opening the implementation handoff.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `evaluation-instances` | The ticket's feature: answer file, `appVersion`, `agentPackages`, `orgs`, package rule, tool description | — |
| `agent-packages` | `validatePackageRoot` now takes an Org-only folder, for an import too, and its refusal text changed | — |
| `github-connection` | Two of its gated tests assert the old refusal text | 3 (behavior replaced) |
| `updates` | `update-notifications-live` refuses a revision that is no package, by the same rule | 3 |
| `server-lifecycle` | A server composition changed: `compositions/evaluation-instance-composition.ts` now imports `node-update/node-update-routes.js` | 9 |
| `others` | Every ticket | — |

Not picked:

- `migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime` (also named by rule 9): no startup
  order, migration or composition order changed; one value is passed into one existing owner. A node and an
  instance both start from `dist/` in the evaluation lifecycle E2E, and the module-cycle check covers the new
  import.
- `team-org-definitions`, `orgs`: the instance client reads the existing Org list and problem queries; no Org
  definition, check or run code changed. That an Org of an Org-only package runs is proven by a live case.
- `mcp-and-tool-lists`, `agent-tools`, runtime groups (rule 2): no tool added or removed, only the two tools'
  description text; their tests are in `evaluation-instances`.
- All other groups: no source, schema, setting or shared helper of theirs changed.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `evaluation-instances` | Both | Reuse IMP-03, IMP-04; live cases |
| `agent-packages` | Both | Reuse IMP-03, IMP-05, IMP-08; Settings page case |
| `github-connection` | Both | Reuse IMP-03, IMP-07; the two live cases need the test vault |
| `updates` | Both | Reuse IMP-15 |
| `server-lifecycle` | Both | Reuse IMP-03, IMP-06 |
| `others` | Both | Reuse IMP-03 |

The two picks are the same. The plan's reading of rule 9 also matches mine.

### Group Evaluation

Judged after the cases ran, from each group's file list (`pnpm test-catalog:files <group>`) and the ticket's test
diff. No test was added, moved or removed by API/E2E, so no group changed.

| Group | Files | My Answer | Reason | Plan's Answer |
| --- | --- | --- | --- | --- |
| `evaluation-instances` | 9 | Still one feature | Start and stop of evaluation instances: the tools, the caller, model access, process, run records, sandbox | Same |
| `agent-packages` | 30 | Still one feature | What a package is, importing, updating and reloading it; the ticket adds cases to two package files | Same |
| `github-connection` | 11 | Still one feature | Private repositories through the connection; the ticket changes two expected sentences | Same |
| `updates` | 42 | Still one feature | Update checks and installs; one comment changed | Same |

### Round 2 (IR-002, SR-008): independent pick

Written from `TEST-CATALOG.md`, `TESTING.md`, REQ-012, the design spec's SR-008 change and the source diff
`5a0f0c5eb5..a9c5fef298`, before opening the implementation handoff.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `acp-runtime` | The shared ACP converter and session changed | runtimes |
| `grok-runtime` | The Grok profile now says Grok reports no start; the web folder reads the same events | runtimes |
| `deepseek-runtime` | Shares the converter; AC-013 requires it unchanged | shared runtime behaviour |
| `others` | Every ticket | — |

Search for the changed names (`AcpSessionUpdateConverter(`, `omitsToolCallStart`, profile constructions) is part of the
cases below. Not picked: `memory` and `work-journal` (they consume the same event, which only comes earlier; no record
shape or rendering changed), `evaluation-instances` (no change; the live case runs through it).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/evaluation-instances/evaluation-instances.test.ts` | Start, refusal, answer file, version, Org-only, failed write | AC-001 to AC-003 | Still Valid (updated by implementation) | diff read | Reuse IMP-03 |
| `.../unit/agent-tools/evaluation-instances/evaluation-instance-tools.test.ts` | Tool answer and texts | AC-001, AC-002 | Still Valid | diff read | Reuse IMP-03 |
| `.../unit/agent-packages/package-root-summary.test.ts`, `agent-package-service.test.ts` | Package rule, Org-only import | AC-003, AC-004 | Still Valid | diff read | Reuse IMP-03 |
| `.../e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` (EVI-1 to EVI-7) | Built server; EVI-7 new | AC-001 to AC-004 | Still Valid | diff read; IMP-04 7 passed | Reuse |
| `.../e2e/github-connection/github-private-repository-{built-server,docker-node}.e2e.test.ts` | Refusal text over real GitHub | preserved | Still Valid (text updated) | diff read | Live parts Not Tested |
| `.../e2e/update-notifications/update-notifications-live.e2e.test.ts` | A revision that is no package fails | preserved | Still Valid | comment only | Reuse IMP-15 |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | build | No user sequence | typecheck, build | Reused | IMP-01, IMP-02, IMP-20 | Code unchanged since (`a0a21bff85` adds documents only) |
| R-02 | AC-001 to AC-004, AC-011 | No user sequence | unit, integration, architecture of the picked groups | Reused | IMP-03 | same |
| R-03 | AC-001 to AC-004, AC-011 | No user sequence | built-server E2E | Reused | IMP-04 to IMP-08 | same |
| R-04 | preserved | No user sequence | `updates` | Reused | IMP-15 | same |
| R-05 | gates | No user sequence | catalog, licensing, hygiene, module cycles, secrets | Reused | IMP-10, 12, 13, 21, 22, 23 | same; catalog and secrets run again after my commit |
| R-06 | AC-001, AC-002, AC-005 to AC-009, AC-012, QR-001 | UC-003, as written | built server + both scripts, stand-in model | Reused | IMP-14 (47 checks) | same code, scripts of `cb108ce` |
| R-07 | AC-006, AC-007, AC-008, AC-009, AC-012 on Claude | UC-003, as written | both parts, Claude Haiku | Reused | IMP-17 (21 checks) | same |
| API-01 | AC-006 | Passed | script's name mapping when `default` and a named entry share a full name | Temporary Probe | the real `instance.mjs` against a stub instance that lists models as the Claude program does (E-15) | The agents repository has no test runner |
| E2E-01 | DEC-004; AC-005, AC-007, AC-009 | Passed | new skill's scripts on the released app 1.5.24-beta.3 | Journey | isolated instance of the installed app, stand-in model; Org-only refusal and workaround; answer file written as the skill says; agent, Team, Org, `--to` a member; wait; scan | Needs the released app |
| E2E-02 | AC-001, AC-002, AC-004, QR-002, UC-007 | UC-007, as written | packaged app built from this worktree | Journey | isolated instance: Settings imports an Org-only package, listed, its Org answers; start answer has `appVersion`, 0600 file, no key | Packaged app and page |
| E2E-03 | AC-010; AC-005, AC-007, AC-009, AC-012 | UC-003, as written | an evaluator with the new skill in the packaged app | Journey | one change, old against new; count what the evaluator writes by hand; read its report. Rerun with evaluator and tested agent on Claude Opus 5.6, high effort (founder's rule, 2027-01-01; SR-006, DEC-007) | Only a real evaluation shows it; only Opus 5.6 counts as proof for this team |
| RT-01 | AC-005 to AC-008, AC-012, QR-001 | UC-005, as written | Codex | Temporary Probe | built node + instance: a turn with text, command and reply; short wait; `wait`; `say`; full name | Real runtime records |
| RT-02 | as RT-01 | UC-005, as written | Antigravity | Temporary Probe | as RT-01 | same |
| RT-03 | as RT-01 | UC-005, as written | Grok | Temporary Probe | as RT-01 | same |
| RT-04 | AC-007, UC-009 | Passed | Claude: background command; message while working; an agent that delegates | Temporary Probe | built node + instance | same |
| E2E-04 | preserved (BS-L1) | No user sequence | refusal text over a real private repository | Existing Test | `RUN_GITHUB_PRIVATE_REPOSITORY_E2E=1` with the test vault | Not Tested: sharing node cannot be started |

- Test progress log needed: `Yes`

### Round 2 cases (IR-002, REQ-012, AC-013)

Reused from implementation, same code (`a9c5fef298`; the server build used here is from it): IMP-25, IMP-26 (typecheck,
build), IMP-31, IMP-34, IMP-35 (the three runtime groups, delegation, conversation order), IMP-32's DeepSeek part,
IMP-33 (real Grok CLIs 1.0.122 and 2.0.31 with a local model, 60/60), IMP-42 to IMP-46 (gates).

Durable coverage: the IR-002 unit tests are `Still Valid`: they hold the start at the second message, the refusals and a
profile without the field. Nothing is added: the record is written from the same event by an unchanged, already tested
path, and the live cases prove the join.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| GK-01 | AC-013 (DeepSeek unchanged, same arguments, one result) | No user sequence | converter before and after, on recorded streams | Measurement | `probes/converter-diff.mjs` | Shows what changes and what does not, for each profile and mode |
| GK-02 | UC-012; AC-013, AC-008 | UC-012, as written | agent on real Grok without approval, silent 25 s command | Live | `probes/run-grok-start.sh agent` | The criterion's own case |
| GK-03 | UC-012; AC-013 | UC-012, as written | Team member; an AutoByteus tool call | Live | `... team` | Same |
| GK-04 | UC-012; AC-013 | UC-012, as written | Org member | Live | `... org` | The request names it; not run by implementation |
| GK-05 | UC-012; AC-013 ("a failed or interrupted call ends as now") | UC-012 for the failure; the user pressing Stop during a long command | a failing command and Stop, real Grok | Live | `... fail,stop` | A call now starts before it ends, so its other endings matter |
| GK-06 | UC-012 preserved; AC-013 ("with approval", "a denied call") | UC-012, as written for approval mode | approve one call, deny another, real Grok | Live | `... approval` | Not run live by implementation |
| GK-07 | UC-005; AC-008 on Grok (round 1's RT-03) | UC-005, as written | a real evaluation instance and the script | Live | `probes/run-runtime.sh GK-07 grok_build '^grok-4\.7$' command` | The exact case that failed in round 1 |

Group evaluation for round 2: IR-002 adds cases to two files of `acp-runtime` (17 test files), still one feature (the
ACP layer); no test was added, moved or removed by API/E2E. The same answer as the plan's.

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | `run --model <full name>` where the list has `default` and `opus[1m]` on one full name | The evaluator gives the full name its records show | none (0) | The list is stubbed in the shape observed in the Claude program (E-15) | Passed | |
| E2E-01 | The agents repository merges; the evaluation team uses the new skill on the app it has | The evaluation team, every evaluation until the next release | none (0) | Model is a stand-in | Passed | |
| RT-04a | A tested agent starts a long command in the background and ends its turn; the evaluator's command waits | Coding agents do this with builds and servers; the evaluator just waits | none (0) | 20 s command; real ones take minutes | Passed | |
| RT-04b | The tested agent is still at work after `run`'s wait; the evaluator sends a further message | The evaluator, as the user, to correct or stop a long step | none (0) beyond its choice to send | 25 s command in place of a long build; `--minutes` short | Passed | |
| RT-04c | A tested agent gives part of its job to another agent and ends its turn | A coordinating agent under test | none (0) | short command in the delegate | Passed | |

## Durable Coverage To Add

None planned. The app side is covered by unit and built-server cases; the scripts have no test runner.

## Durable Coverage To Update

None planned.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron; guideline: `TESTING.md` rules 1 to 5 and `docs/isolated-app-instances.md`
- Web-equivalent behavior: Settings → Agent Packages import
- Shell-specific: `appVersion` from the desktop app's environment; scripts under the app's own Node
- Approach: one isolated instance of a build of this worktree, its own data folder and ports; a second isolated
  instance of the installed release for E2E-01
- The user's running AutoByteus and its data are not used; only instances started by this run are stopped

## Live Environment And Fixture Plan

- Order: API-01, RT cases and E2E-01 first (light); the desktop build when the load allows
- Data: invented agents in temporary packages; no real repository, no private content
- Accounts: the signed-in Claude, Codex, Antigravity and Grok; cheap models; a few short turns each
- Evidence: command output, records' types and times, app state; logs without credentials
- Cleanup: instances, nodes, temporary homes and folders of this run; session folders that the runtimes keep are
  listed

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| DeepSeek runtime live | Needs the test vault key; its relay address is fixed, so a stand-in cannot take its place | Unknown for AC-008: it shares the ACP record path with Grok, where AC-008 fails (RT-03). Not required (user, 2027-01-01) | No | None |
| BS-L1, BS-D1 (live GitHub) | Test vault not running; BS-D1 also needs an image build | Negligible: one expected sentence, asserted exactly by a unit test and seen against real GitHub (IMP-14) | No | None |
| Linux and Windows instances | No platform-specific code changed; the scan's path rule is unchanged | Low | No | None |
| Docker node `appVersion` | Same variable, set by unchanged supervisor code | Negligible | No | None |

## Ambiguities Or Reroute Triggers

| Found By | What | Preliminary Classification | For |
| --- | --- | --- | --- |
| RT-03 | On Grok a command that is still running has no `tool_call` record: the server records it when the call ends. `wait` therefore cannot name the command or its start time (AC-008, REQ-007). The design assumed the record is written at the tool's start (E-14) | `Design Impact` | Settled 2027-01-01: the user does not require Grok (`API-REV-002`) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `No`
- Reroute Required Before Validation Execution: `No` (the finding came from execution; the other cases ran to their end)
