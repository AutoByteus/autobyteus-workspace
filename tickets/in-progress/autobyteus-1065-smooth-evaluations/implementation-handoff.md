# Implementation Handoff — autobyteus-1065 smooth evaluations

## Upstream Artifact Package

Ticket folder `<T>`: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1065-smooth-evaluations/tickets/in-progress/autobyteus-1065-smooth-evaluations`

- Upstream review applicability and handoff-rule result: no independent architecture review (`Medium`, `Low`); sent here by `solution_designer`'s second rule.
- Requirements doc: `<T>/requirements-doc.md` (approved: SR-001 with REQ-011 of SR-004)
- Investigation notes: `<T>/investigation-notes.md`
- Solution revision record: `<T>/solution-revision-record.md`
- Design spec: `<T>/design-spec.md` (SR-005)
- Supplemental: `<T>/solution-handoff.md`, `<T>/follow-ups.md`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: `N/A`

## Current Implementation Summary

Two repositories, one ticket.

- **App** (superrepo `autobyteus-workspace-superrepo`): the answer of `start_evaluation_instance` also lies in `answer.json` (0600, written last) and adds `answerFile`, `appVersion` (when the server knows it), `agentPackages` and `orgs`. An instance takes a package by the import's rule (`validatePackageRoot`), which now counts `agent-orgs/`. Tool texts and the module doc say so.
- **Skill** (`autobyteus-agents`, `agent-package-evaluation`): `instance.mjs` is rewritten (`models`, `run`, `say`, `wait`, `gql` over one or several instances from their answer files, one finish rule, a model by ID or full name, what still runs, and the run details: workspace, each agent's last message and Work Journal folder). `scan-transcript.mjs` takes the answer files and works out own and foreign folders. `SKILL.md` sections 3 to 5.

Commits: superrepo `f99a05d664` (code) and the commits after it that hold the ticket's documents, `autobyteus-agents` `cb108ce`. Neither is pushed. At 10:45 on 2027-01-01 `origin/personal` was `c73c82f468`, one documentation commit past the base `f3b0b19827`, with no shared file and a clean `merge-tree`; `origin/main` of the agents repository was still `5d01b4a`.

**The agents repository's commit check** asks for an `agent-package-quality-check` analysis for a skill change, which the design did not mention. I ran that check after writing the text; it is at `/Users/normy/autobyteus_org/autobyteus-agents/tickets/in-progress/autobyteus-1065-smooth-evaluations/agent-package-analysis.md` (ignored there; the branch's `packageAnalysis` setting names it). Nobody else reviewed the skill text. From it: three sentences made clearer, and the step 5 gap that became SR-005.

- Implementation cycle: `Initial`
- Implementation revision record: `<T>/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001` to `SR-005`
- Related architecture-review, code-review, API/E2E, delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Paused once, at the user's request (2027-01-01), while SR-004 was decided; the "run details" name and SR-005 came after it.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification: `design-spec.md`, "Task Size And Architectural Risk"
- Classification: `Confirmed`
- Evidence: the eight server source files of the design's target mapping and the one skill; optional fields on an answer whose only program reader is the changed script; no new server API, no change of run creation or the WebSocket protocol, no key in the new file (the design's escalation triggers).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

`S` = `autobyteus-server-ts`, `K` = `autobyteus-agents/agents/agent-package-creator/skills/agent-package-evaluation`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The start's answer also lies in a file it names, with version and packages | `EvaluationInstances.bringUp` builds the answer, `EvaluationInstanceFolder.writeAnswer` writes it after the last check, both tool forms return it; `appVersion` from `embeddedServerVersionFromEnvironment()`, passed by the composition | Done |
| UC-002 | A package with only Agent Orgs is tested and its Orgs listed | `checkedPackages` → `validatePackageRoot` → import → `definitions` asks `agentOrgDefinitions` and their problems → `orgs` | Done. A folder with no package folder is refused by name, nothing made |
| UC-003 | One command for one or several instances | `K/scripts/instance.mjs run --text`: model name → create → send on the run's socket → `follow`; each instance's lines under its file, in the given order | Done |
| UC-004 | Short and full model names, for agent, Team, member, Org | `asListed`: a listed ID as it is; else the entry with that full name, the first not `default`; else refused with every name, before a run exists | Done |
| UC-005 | The wait ends with the answer, says what runs, says when nothing was done; run details | `untilDone` (status from `/ws/run-status`, answer from the raw records), `stillRunning`, `follow`, `journalOf` | Done |
| UC-006 | The scan takes all tests' files | `K/scripts/scan-transcript.mjs`: per test own = instance folder, its packages, `--allow`; foreign = markers, the other tests, `~/.autobyteus` | Done |
| UC-007 | Settings imports a package with only Agent Orgs | `validatePackageRoot` | Done |
| UC-008 | Further tests: earlier readable results out of reach | `K/SKILL.md` section 5 | Done (text) |
| UC-009 | Team, Org or delegating agent: 30 idle seconds, as before | `untilDone` | Preserved |
| UC-010 | Stop, sweep or refusal deletes everything of an instance | unchanged removal; `answer.json` lies in the folder | Preserved |
| UC-011 | Creating a run in the app reads no model list | no change there | Preserved |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `S/src/evaluation-instances/`: `evaluation-instances.ts`, `-folder.ts`, `-contents.ts`, `-client.ts`, `-calls.ts`
- `S/src/agent-packages/utils/package-root-summary.ts`, `S/src/compositions/evaluation-instance-composition.ts`, `S/src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts`, `S/docs/modules/evaluation_instances.md`
- `K/scripts/instance.mjs`, `K/scripts/scan-transcript.mjs`, `K/SKILL.md`

## Important Assumptions

- The one package rule also serves a GitHub package's install and update (`github-agent-package-installer.ts`) and `agent-package-service.ts`: a new revision with only `agent-orgs/` is now accepted there too.
- The Work Journal lies beside an agent's raw records and is written just after a turn. The script waits up to 1 s for a missing one, then says `none`.
- "Worked" means a record of the agent's own (`assistant`, `reasoning`, `tool_call`, `tool_result`, `turn_failure`): a new run already holds its `system_instruction` record.

## Known Risks

- A runtime that writes its last message after its status turns idle: the script waits for the record, or falls to the 30 s rule (design risk).
- The scan is a text search with rules for what is a path and what is a process line; a new shape of output could be missed or flagged.
- The open work of autobyteus-764 also edits `K/SKILL.md`; the edits here are small and local.
- Journals and the finish rule are shown with the stand-in model (AutoByteus runtime) and Claude Agent SDK only; Codex, Antigravity, Grok and DeepSeek were not run.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Duplicated Policy` (small): the instance had its own list of package folders
- Reviewed refactor decision: `Refactor Needed Now` (only that list, which goes)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence: `PACKAGE_FOLDERS` and `isFolder` are gone; `checkedPackages` calls `validatePackageRoot`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (the skill's two half sentences for an app without this change are text only, DEC-004)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. The unread-name list (IMP-19) is answered: the new `orgs` is read through the start's answer; the package counts are read by the GraphQL package type; `InstanceDefinitions`, `EvaluationInstancesDependencies` and `InstanceProcessHandle` are older type exports that name public signatures. No unused local in the changed server files (IMP-20) or the two scripts (a count of each declared name).
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied, weaknesses routed upstream: `Yes` (the two half sentences, fixed by SR-003)
- Deviations from a design principle: `None`
- Source-file size guardrails: `Yes`. Assessed: `instance.mjs` is 266 effective non-empty lines with 297 added and 104 removed, over the 220 delta signal (the design estimated about 220 lines). It stays one file, as the design decided: it runs with the instance's `nodeJsProgram`, with nothing installed.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it: `Yes`. `answer.json` and `test-run.json` live in an instance's folder, which goes with the instance.
- Migration: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- `autobyteus-agents` has no test runner and the scripts have no dependencies; they run with the instance's `nodeJsProgram`.
- The superrepo worktree was installed and built (`pnpm install --frozen-lockfile`, source preparation, `build:full`). The untracked `dist/` folders of the two application SDK packages are that build's output and are not committed.

## Test Impact Plan

Written before the first source edit (2027-01-01).

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `evaluation-instances` | The start's answer, the answer file, the package check, the Orgs | 1 (`EvaluationInstances` gets a required `appVersion`; only this group's tests construct it), 3 |
| `agent-packages` | The package rule and its refusal sentence (`validatePackageRoot`) | 3 |
| `github-connection` | Two gated tests assert the old refusal sentence word for word | 3 |
| `server-lifecycle` | `src/compositions/evaluation-instance-composition.ts` lies in its code | — |
| `others` | Always | — |

Kind 9 ("server composition") is not applied to its other groups (`migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime`): no startup order or wiring changes, one value is added to one constructor call.

Unaffected areas: every other group — the change touches no run creation, run status, stream, shared GraphQL type, stored data, runtime or web code.

Search: every name the change removes or reworks, and every owner it changes (`git grep -P`, tickets left out).

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `validatePackageRoot` and its sentence | `validatePackageRoot\|must contain at least one directory` | `package-root-summary.test.ts`, both `github-private-repository-{built-server,docker-node}.e2e.test.ts` (the application-package `validatePackageRoot` hits are another method of the same name) |
| `checkedPackages`, `PACKAGE_FOLDERS`, "has no 'agents' or 'agent-teams' folder" | `checkedPackages\|PACKAGE_FOLDERS\|is not an agent package` | `evaluation-instances.test.ts`, `evaluation-instance-tools.test.ts`, lifecycle E2E (by refusal code only) |
| `EvaluationInstances`, `StartedEvaluationInstance`, `EvaluationInstanceFolder`, `EvaluationInstanceClient` | `new EvaluationInstances\(\|StartedEvaluationInstance\|EvaluationInstanceFolder\b\|EvaluationInstanceClient\b` | `evaluation-instances.test.ts`, `evaluation-instance-sandbox.test.ts` (folder only) |
| Tool texts | `start_evaluation_instance`, description sentences | `evaluation-instance-tools.test.ts`, lifecycle E2E |

Coverage decisions. The cases are taken from the words of AC-001 to AC-009.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/agent-packages/package-root-summary.test.ts` | agent-packages | Needs Update + Add | AC-003, AC-004 | `agent-orgs/` alone counts; the refusal names all four folders |
| `unit/agent-packages/agent-package-service.test.ts` | agent-packages | Add (if no local-import case covers it) | AC-004 | A package with only `agent-orgs/` imports and is listed |
| `unit/evaluation-instances/evaluation-instances.test.ts` | evaluation-instances | Needs Update + Add | AC-001, AC-002, AC-003 | `answerFile` 0600, JSON equals the answer, gone after the stop; refused start leaves no folder; a failed write is a failed start; `appVersion` there / missing; `agentPackages`; Org-only package accepted and `orgs` listed with a load problem; folder without package folders refused naming it, nothing made |
| `unit/agent-tools/evaluation-instances/evaluation-instance-tools.test.ts` | evaluation-instances | Needs Update | AC-001, AC-002 | New fields; an empty `orgs` is left out; descriptions name the fields |
| `e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | evaluation-instances | Add | AC-001, AC-002, AC-003, AC-004 | On the built server: the file, the version a node was started with, an Org-only package imported, its Org run answering, the Org's own GraphQL list |
| `e2e/github-connection/github-private-repository-built-server.e2e.test.ts`, `github-private-repository-docker-node.e2e.test.ts` | github-connection | Needs Update | — (preserved) | The new refusal sentence |
| Other tests of the picked groups | all | Still Valid | AC-011 | — |

Scripts (`autobyteus-agents` has no test runner): checked against a built server of this branch, both parts joined, with records saved as evidence without private content.

| Script case (words of the AC) | AC | How |
| --- | --- | --- |
| One command, two instances, both at work at the same time, each answer under its instance's name; one fails: its reason, the other's answer, exit code | AC-005 | Joined run, stand-in model |
| `run` with a listed name and with the full name, for an agent, a Team, a member, an Org; unknown name: exit before a run exists, every name listed | AC-006 | Joined run with a real runtime that has full names |
| Answer within 3 s of the turn's end; a further message at once gets its own answer; two or more agents keep 30 s; a failed turn: its reason | AC-007 | Joined run, timed |
| `wait` with a short time while a command runs: command and start; an agent that never started: reason or log lines | AC-008 | Joined run |
| Scan two tests: clean runs give no finding, own programs included; a run that read the other test's folder: finding | AC-009 | Joined run and a prepared record |
| For each agent the path of its `work_journal` folder, holding this test's journal; an agent without one: said so; once per run the workspace; an agent and a Team; a later `wait` (added with SR-004, before the edit of `instance.mjs`) | AC-012 | Joined run: the journal's text is read for the sent message and the answer; a Team member that has not worked; `say` and `wait` in later calls; `--workspace`; a `--run` that is not the last one prints no workspace |

- Selected to run: see Checks Run.

Added during the work: group `updates` (a GitHub package's update runs the changed package rule; kind 3). Its ungated live test `e2e/update-notifications/update-notifications-live.e2e.test.ts` is `Needs Update` in one comment only, and preserved in behavior (a README-only revision still fails).

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `evaluation-instances` | 9 → 9 | Still one feature | The new cases are the start's answer and package check of that feature |
| `agent-packages` | 30 → 30 | Still one feature | One import case and the package rule's cases |
| `github-connection` | 11 → 11 | Still one feature | Two expected sentences |
| `updates` | 42 → 42 | Still one feature | One comment |

## Checks Run

Server sources were tested as the working tree on `f3b0b19827` and committed unchanged as `f99a05d664`; the scripts of IMP-14 and IMP-17 are those of `cb108ce` (only `SKILL.md` text changed after them). Environment: macOS (Darwin 25.6.0 arm64), Node 22.23.1, pnpm 10.28.2, a clean environment with `PATH`, `HOME`, `TMPDIR` (from IMP-17 also `USER`, `LOGNAME`). `S/` is where server commands ran. Evidence files are in `<T>/evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm typecheck` | `f99a05d664` content | as above | server | - | Pass | `IMP-01-02-typecheck-build.txt` | `exit 0` |
| IMP-02 | `pnpm build:full` | `f99a05d664` content | as above | server build used by IMP-04 to IMP-17 | - | Pass | same | `exit 0` |
| IMP-03 | `vitest run` of the unit, integration and architecture files of the five picked groups, `--maxWorkers=2` | `f99a05d664` content | as above, load about 35 | changed server code and its groups | AC-001 to AC-004, AC-011 | Pass | `IMP-03-unit-integration.txt` | 118 files passed, 2 skipped; 824 tests passed, 3 skipped |
| IMP-04 | `vitest run` lifecycle E2E | `f99a05d664` content | as above | built server, real instances | AC-001 to AC-004 | Pass | `IMP-04-08-e2e.txt` | 7 passed, the new EVI-7 among them |
| IMP-05 | three `agent-packages` E2E files | same | as above | package import over GraphQL | AC-004, AC-011 | Pass | same | 8 passed 2 skipped (Antigravity gate), 6, 8 |
| IMP-06 | four `server-lifecycle` E2E files, both gates on | same | as above | composition | AC-011 | Pass | same | 2, 1, 3, 1 passed |
| IMP-07 | `github-private-repository-{graphql,built-server}` E2E, gate on | same | as above | package rule over GitHub import | AC-004 | Pass | same | 1 passed; 1 passed 1 skipped (the live case needs the test vault). The first built-server run was cut off by the pause; this is the rerun |
| IMP-08 | `github-agent-package-import` integration, gate on | same | public network | GitHub import | AC-004 | Pass | same | 1 passed |
| IMP-09 | `join-standin.mjs`: built server and both scripts, stand-in model | same | as above | both parts | AC-001, AC-002, AC-005 to AC-009, AC-012 | Fail | `IMP-09-14-join-standin.txt` | found: a never-sent agent was reported as worked (fixed); the driver's stand-in had no stop order (driver fixed) |
| IMP-10 | `pnpm check:test-catalog` | same | as above | test catalog | - | Pass | `IMP-10-13-gates.txt` | `OK` |
| IMP-12 | `python3 scripts/check_licensing.py` | same | as above | repository | - | Pass | same | `Licensing is consistent.` |
| IMP-13 | `python3 scripts/check_repository_artifact_hygiene.py` | same | as above | repository | - | Pass | same | `exit 0` |
| IMP-14 | `join-standin.mjs` on the final scripts | `f99a05d664` + `cb108ce` scripts | stand-in model, two instances | both parts | AC-001, AC-002, AC-005 to AC-009, AC-012; a run of an Org (AC-003; Org-only package: IMP-04) | Pass | `IMP-09-14-join-standin.txt` | 47 `PASS`, 0 `FAIL`; `ended 0.5 s after the later answer was recorded` |
| IMP-15 | `vitest run tests/e2e/update-notifications tests/unit/api/graphql/updates tests/unit/update-notifications` | `f99a05d664` content | `env -i`, temporary `HOME` | GitHub package update | preserved | Pass | `IMP-15-updates-group.txt` | 12 files, 94 tests passed |
| IMP-16 | `join-claude.mjs` without `USER` | `f99a05d664` + scripts | Claude runtime not signed in | both parts | AC-008 | Fail | `IMP-16-17-join-claude.txt` | my environment: the keychain sign-in needs `USER`; the script printed `TURN FAILED (RUNTIME_NOT_SIGNED_IN): …` |
| IMP-17 | `join-claude.mjs`: same two parts, Claude Agent SDK, Claude Haiku | `f99a05d664` + `cb108ce` scripts | built server, the user's Claude sign-in | both parts on a real runtime | AC-006, AC-007, AC-008, AC-009, AC-012 | Pass | same | 21 `PASS`; `listed as haiku, full name claude-haiku-5-5`; `works: Bash "sleep 45" since …` |
| IMP-19 | `unread-names.py f3b0b19827 HEAD autobyteus-server-ts/src` | `f99a05d664` | as above | changed server sources | - | Pass | `IMP-19-20-dead-code.txt` | every line answered under Legacy |
| IMP-20 | `tsc --noEmit --noUnusedLocals --noUnusedParameters` | `f99a05d664` | as above | server | - | Pass | same | 39 reports, none in a changed file |
| IMP-21 | `pnpm check:module-cycles --ticket` (IMP-11 ran before the commit and IMP-18 after the base moved; neither could compare) | `f99a05d664` | as above | server imports | - | Pass | `IMP-21-module-cycles.txt` | `result: no new reciprocal folder pair` |
| IMP-22 | `scripts/check_secrets.sh` | `b0eb6deefa` | as above | both superrepo commits | - | Pass | `IMP-22-23-gates.txt` | `secret gate: PASS` |
| IMP-23 | `python3 scripts/check_repository_artifact_hygiene.py`, again with the ticket's files tracked | `b0eb6deefa` | as above | repository | - | Pass | same | `Repository artifact hygiene check passed.` |

IMP-21's three review lines are two new imports, both meant: `compositions → node-update` (the composition passes the app's version in; `node-update` owns reading it) and `evaluation-instances → agent-packages` (the one package rule, DEC-002).

Join drivers for reruns: `<T>/evidence/join-standin.mjs`, `join-claude.mjs` (arguments: superrepo worktree, scripts folder).

- Base merged this round: `No`.
- Not run, and why:
  - The live cases `BS-L1` (`github-private-repository-built-server`) and `BS-D1` (`…-docker-node`): the test vault was not running. Both hold the new refusal sentence, which a unit test asserts exactly and IMP-14 saw against a real public repository.
  - AC-010, a real evaluation by an evaluator with the new skill.
  - The finish rule, journals and model names on Codex, Antigravity, Grok and DeepSeek.
  - `appVersion` on a packaged app or Docker node (both set `AUTOBYTEUS_RELEASE_VERSION`; tried with a server started with it). Instances on Linux or Windows.
  - Two Antigravity-gated cases (IMP-05), the download test that needs `AUTOBYTEUS_DOWNLOAD_TEST_URL`, and the picked groups' web specs (no web code or shared type changed).

**What the live runs left on this Mac:** IMP-17 sent a few invented one-line messages to Anthropic on the user's Claude sign-in. Claude Code keeps two session folders of the test instances under `~/.claude/projects` (names ending `ei-67a87dfcae-work`, which reached no provider, and `ei-6b1c4f9ff3-work`). Nothing new in Documents; no test server or instance is left.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no rendered frontend changes (server, tool texts, a command-line script and skill text).

## Downstream Coverage Hints / Suggested Scenarios

- A real evaluation, old text against new, with the new skill (AC-010). Watch the evaluator's command tool: `run` can wait up to 9 minutes, as the old `wait` did; if the tool cuts it, `wait` goes on. With several instances the answers print when all are done.
- The finish rule and the journal path on a runtime the evaluator really tests besides Claude (design risk: a last message written after idle).
- More than 6 tests: batches, with the saved answer files given to later scans (SR-005).
- `appVersion` from a packaged app or a Docker node (AC-002).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: independent coverage of AC-001 to AC-012, including AC-010, which only a real evaluation shows.
