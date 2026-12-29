# API/E2E Coverage Investigation · autobyteus-159 (Round 36) `dead-exports-sweep-5`

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001 revised by SR-003)
- Investigation Notes: [investigation-notes.md](investigation-notes.md) (E1–E13)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec: [design-spec.md](design-spec.md)
- Supplemental Task Artifacts: `evidence/SD-01` to `SD-05`, [follow-ups.md](follow-ups.md)
- Design Review Report: [design-review-report.md](design-review-report.md); [architecture-review-revision-record.md](architecture-review-revision-record.md) (ARCH-REV-002 Pass)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md); [implementation-revision-record.md](implementation-revision-record.md) (IR-001)
- Code Review Report: [code-review-report.md](code-review-report.md); [code-review-revision-record.md](code-review-revision-record.md) (CRR-001 Pass)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001` after the first result
- Current Investigation Round: 1
- Trigger: implementation review passed, CRR-001
- Commit under test: `272d0f9ca7` (source last changed at `376637b09b`, tests at `160b65fe4e`); base `f32d3d37a1`

## Current Requirement And Design Basis

Dead code leaves four server modules (`agent-packages`, `collaboration-definition-admission`, `personal-settings`, `skill-update-notices`) and their readers; one folder-name rule replaces two. Nothing the node does changes (REQ-002), and no production behaviour loses its check (REQ-003). The only unread label that goes is `skill_update_notice` in a notice message's metadata (DEC-005). The one place with real logic in the edit is the archive extraction.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-005.
- Real-use scenarios added from investigating the implemented behavior: an update whose new revision adds a skill name the user already has (the rollback path); an update whose download is broken; an update after the user edited the installed files (capture and backup); a repository that is not an agent package; a stopped run continued after its skill changed (the stored seen versions).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer, not tested: an import without a revision; a save without `expectedRevision`.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 dead code gone | Changed (structure) | AC-001 | Reused flag, scan and unused-name checks |
| UC-002 package import, check, update, remove | Passing through | AC-002, AC-005, E4–E6 | Built server, head against base: stubbed GitHub (API-03), real GitHub (API-04), local folders (API-05); Windows command order (API-08) |
| UC-003 save and broken lists | Passing through | AC-002 | Built server, head against base (API-06) |
| UC-004 skill update notices | Passing through | AC-002, AC-004 | Native run with a stand-in model, head against base (API-07) |
| UC-005 agent listing | Passing through | E7 | Built server, head against base (API-05) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | 24 source files, removals in place | 168 suites (IMP-10), 77 more (IMP-11), AGY suites (IMP-24 to 26) | a removal that only the real composition of a built server would miss | built server |
| API / transport / contract | Yes (types only) | `definition-problems.ts`; no schema change | typecheck | a schema or answer difference | GraphQL, head against base |
| Filesystem and archive | Yes | installer extraction, stores | installer unit cases with real `.tar.gz` and a scripted `tar.exe` | the built server's real `tar` through update and rollback | built server |
| Process / lifecycle (watcher, run restore) | Yes | skill watcher, tracker, composition | fake-clock and integration suites | the production composition with the real times | built server with a run |
| Persisted-data transition | No (`Not Affected`) | — | — | formats compared on disk, head against base | built server |
| Frontend / browser / desktop shell | No | no web file, GraphQL document or schema change | — | — | — |
| Authentication, workers, distributed | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5`
- Project type and runtime stack: pnpm monorepo; Node 22 server, Linux aarch64
- Project testing guideline: `TESTING.md` with `TEST-CATALOG.md`, repository root
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths: `None` (sources, tests, docs, one baseline number; DEC-007)
- Required environment variables or secrets available: `N/A` (no provider or token is used)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md`, `TEST-CATALOG.md` | project rules | e2e under `env -i`; pick groups from the catalog; never the user's node or data |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | built test server | own data folder, loopback port, owner credential; `environment.NODE_OPTIONS` reaches the server |
| `tests/e2e/helpers/github-head-read-stub.ts`, `agent-packages-graphql.e2e.test.ts` | GitHub answers | which URLs and answers an import, check and download need |
| `tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts` | stand-in model | LM Studio stand-in on loopback, `LMSTUDIO_HOSTS` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build` | about 45 s | exit 0 | — |
| Base control | `tests/.tmp/api159-base` | copy of `dist` with the changed modules compiled from `f32d3d37a1`, bind-mounted in a private mount namespace | marker: a removed export is present only on base | — | removed |
| Built test server | `autobyteus-server-ts` | `startBuiltTestServer` | data under `tests/.tmp/api159-*` | `/rest/health` | stopped by the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| GitHub package revisions | written by the probe; answered by a preload that wraps `fetch` for the three GitHub hosts | no request reaches GitHub in API-03 | removed; evidence kept |
| Public repository | `https://github.com/AutoByteus/autobyteus-agents` (the live suite's) | anonymous reads only | removed from the test node |
| Model | LM Studio stand-in on 127.0.0.1 | no key | — |

## Independent Group Pick

Not fully independent: the design spec, which I read first, lists its groups. I fixed this pick from the changed files against the catalog's `Code:` lines, and from a search for tests that construct a touched owner, before reading the handoff's Test Impact Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-packages` | `agent-packages`, `agent-package-definitions`, owner constructions | 1 (owner inputs removed or required) |
| `team-org-definitions` | admission, `commit`, two definition services | 1 |
| `agent-definitions` | `personal-settings` | 1 |
| `running-agent-updates` | `skill-update-notices` | 1 |
| `github-connection` | the installer behind private repositories | — |
| `skills`, `updates` | suites that construct a touched owner or use the edited GitHub stub | 1 |
| `others` | every ticket | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| the seven named groups and `others` | Both | reuses IMP-10 to IMP-16, IMP-24 to IMP-26 |
| `agent-runs`, `run-history`, `token-usage`, `collaboration`, `user-files`, `app-runtime`, `app-catalog`, `app-pages`, `orgs`, `teams` | Plan only (files built on the edited Studio services helper) | agreed: the catalog's rule for an edited shared helper; reuses IMP-11 |
| `node-access`, `server-lifecycle` | My search only | each file constructs a touched owner with inputs that stay, is in SD-03, ran in IMP-10 and is compiled by the typecheck |

### Group Evaluation

Filled in after the cases ran.

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `agent-packages` | 10 changed file(s); none added or moved | Still one feature | Import, reload and listing of packages, and reading definitions out of them. Every changed file is about that. The private-skills e2e tests a package's skills, so it belongs here although its source is private | Still one feature | None |
| `agent-definitions` | 2 changed file(s); none added or moved | Still one feature | Defining, customising and editing agents, with the user's own changes to a package's definitions, which the catalog names here. The two changed files are avatars and personal settings | Still one feature | None |
| `team-org-definitions` | 3 changed file(s); none added or moved | Still one feature | Team and org definition files, saves, refusals and pages. The changed admission, package-write and GraphQL files are all about them; runs are in `teams` and `orgs` | Still one feature | None |
| `running-agent-updates` | 4 changed file(s); none added or moved | Still one feature | What a running agent gets and is told when its skills or tool list change. The new helper `tracked-skill-run.ts` serves the two integration suites of this group only | Still one feature | None |
| `skills` | 1 changed file(s); none added or moved | Still one feature | Skill catalog, sources, linking and loading; the changed e2e is the one-skill-per-name catalog. What a running agent is told stays in `running-agent-updates` | Still one feature | None |
| `github-connection` | 1 changed file(s); none added or moved | Still one feature | The node's GitHub connection for private repositories: access rule, limits, token, connection line. The changed e2e reads a private package through it | Still one feature | None |
| `updates` | 3 changed file(s); none added or moved | Still one feature | Update notifications and the updater of the app and runtimes. The three changed files are the notification e2e, schema and request budget | Still one feature | None |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/agent-packages/github-agent-package-installer.test.ts` | extraction with a real archive; three Windows cases | UC-002, AC-004 | Still Valid | IMP-10; faults M01–M03 | reuse; faults rerun |
| `tests/e2e/agent-definitions/agent-packages/agent-packages-graphql.e2e.test.ts` | import, update, rollback through GraphQL | UC-002 | Still Valid | IMP-10; M15, M16 | reuse; faults rerun |
| `tests/{unit,integration}/skill-update-notices/*` | times, retries, watches, stored versions | UC-004 | Still Valid | IMP-10, IMP-18; M05–M09, N01–N03 | reuse; faults rerun (suite edited after SD-05) |
| `tests/unit/collaboration-definition-admission/{definition-admission-service,registered-package-definition-writes}.test.ts` | unavailable results; guarded saves | UC-003 | Still Valid | IMP-18; M11, M12, M14 | reuse; faults rerun (edited after SD-05) |
| the other 27 changed test and helper files | the same behaviour through what production runs | REQ-002 | Still Valid | IMP-10, IMP-11, IMP-18, review CRR-001 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-003, REQ-004 | No user sequence | gates, typechecks, cycles | Reused | IMP-02, IMP-07, IMP-09, IMP-19, IMP-22 | no source change after; web imports no edited helper |
| REU-02 | AC-001 | No user sequence | flags, unused names, scans | Reused | IMP-03 to IMP-05, IMP-20, IMP-21 | same files |
| REU-03 | AC-002 | No user sequence | emitted JavaScript | Reused | IMP-06 | same source |
| REU-04 | REQ-002, AC-003 | No user sequence | server suites, harnesses, `others` | Reused | IMP-10 to IMP-16, IMP-18, IMP-23 to IMP-26 | no source change after; edited suites rerun by IMP-18 |
| REU-05 | AC-005 | No user sequence | live import through the service | Reused | IMP-17 | same source |
| API-01 | AC-002 | No user sequence | built `dist`, head against base | Temporary Probe | build both; list the JavaScript files that differ; check a removed name marks the base | the control the next cases need |
| API-02 | AC-004 | No user sequence | unit, integration and e2e suites under 19 faults | Temporary Probe | SD-05 M01–M16 and N01–N03 on the committed head, after an unfaulted baseline | 8 of the faults are caught by suites edited after SD-05 ran |
| API-03 | UC-002, UC-004 of packages · AC-002 | Passed | built server, GraphQL, data folder; GitHub stubbed | Temporary Probe | import, check, edit installed files, update, clashing-skill update, broken download, non-package repository, remove; compare answers and every file, head against base | real `tar`, capture, backup and rollback through the shipped composition |
| API-04 | UC-002 · AC-005 | UC-*, as written | built server, real public GitHub | Temporary Probe | import, check, list, remove; head against base | the shipped server with the real network |
| API-05 | UC-002, UC-005 | UC-*, as written | built server, local packages | Temporary Probe | two packages with a shared agent id and `_` folders: import, list, remove | the folder rule that was merged |
| API-06 | UC-003 · AC-002 | UC-*, as written | built server, GraphQL | Temporary Probe | valid and stale saves, broken and repaired definitions, package and personal saves (autobyteus-158's probe), head against base | `commit` and admission fields changed |
| API-07 | UC-004 · AC-002 | Passed | built server, native run, watcher, stored run folder | Temporary Probe | first turn, edit skill, next message, burst of edits, quiet turn, edit during a running turn (the busy post, where the removed metadata key was set), stop, edit, continue; compare what the model received, the live frames and what is stored, head against base | the production times and composition |
| API-08 | UC-002 · AC-002 | Passed | built installer module, `win32` spoofed | Temporary Probe | `tar.exe` present, missing, failing: the commands run, head against base | the only logic edit, on the branch nothing here can run for real |
| API-09 | all | No user sequence | repository gates after my commits | Existing Test | secret scan, artifact hygiene | my evidence is committed |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-03 | The user imports a GitHub package, edits an agent's files in it, the repository gets a new commit, he checks and updates; a later commit adds a skill name he already has, and a later download fails | The user who keeps a package up to date; each step is a button in the app | 0: each failure is an ordinary repository or network event | GitHub's three hosts are answered by the test; nothing is delayed | Passed | |
| API-07 | The user's agent is running with a skill; the skill's files are edited; he writes to the agent; later he stops the run, the skill changes, he continues | The user who improves a skill while working | 0 | the model is a stand-in that answers `OK`; waits are longer than the 3 s cap | Passed | |
| API-08 | A Windows user imports a package: Windows has `tar.exe`, lacks it, or it fails on the archive | Every Windows import or update | 0 | the platform name and the `tar` programs are scripted | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| — | None | the behaviour is unchanged and already checked; the faults show the checks bite. Untested behaviour that the base also has is FU-005 |

## Live Environment And Fixture Plan

- Startup order: build head; make the base control; each probe part starts its own server, head and base side by side.
- Environment: `env -i`, scratch `HOME` and `TMPDIR` under `/var/tmp/api159`.
- Evidence: probe JSON lines (head, base and their difference), the fault run's log.
- Cleanup: probe servers, data folders, base control; nothing of the user's.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Extraction on a real Windows machine; macOS | Linux only here | low: same commands in the same order as base (API-08) | No | none; the design accepts it, and no criterion asks for Windows |
| Live-provider and private-repository suites | need keys or a token; no changed path is specific to them | low | No | none |
| Web specs and probes | no web file, document or schema change | none | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `No`
- Reroute Required Before Validation Execution: `No`
