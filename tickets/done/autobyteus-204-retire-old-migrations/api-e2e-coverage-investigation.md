# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002 approved, plus REQ-007 / AC-009)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `release-notes.md`, `follow-ups.md`, `solution-handoff.md`
- Design Review Report: `design-review-report.md` (selected route)
- Architecture Review Revision Record: in the ticket folder
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `N/A` (first round)
- Current Investigation Round: 1
- Trigger: `code_reviewer` source review passed (CRR-002). Task size Large, architectural risk High.
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

All paths in this file are relative to the ticket folder or the worktree root
`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations`.
Code and tests are final at `05247db94d`; `ce1723a3e4` adds documents only.

## Current Requirement And Design Basis

- The 72 app-data migrations that v1.5.14 shipped are gone; ten stay, in the same order.
- Four "waiting for its data migration" states are gone (node identity, Memory Sync, custom
  providers, Projects). Token usage history and application storage keep theirs.
- v1.5.14 is the oldest version that updates directly. Older data is opened once with v1.5.21.
- What must be proven: no current reader needs a removed migration. Data a released v1.5.14 build
  wrote works unchanged; older data works after v1.5.21; the removed features of the cut are gone
  and nothing else changed.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-003, UC-004.
- Real-use scenarios added from investigating the implemented behavior: a user who updates keeps
  working in old runs (a new message in an old run, Team and Org), not only opens them
  (E2E-01); two updated nodes pair again and delegate and sync (E2E-01).
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected as contrived: none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 new install | Passing through | AC-002 | Prove on server and standalone application host: all ten succeed, work starts, second start changes nothing |
| UC-002 update from ≥ v1.5.14 | Passing through (readers must be unchanged) | AC-001, AC-003, AC-004, AC-005 | Upgrade data a released v1.5.14 server wrote |
| UC-003 Settings data upgrades | Changed | AC-006 | Lists only the ten; retry of a removed one refused |
| UC-004 older data via v1.5.21 | New (documented path) | AC-007, AC-008 | Pre-v1.5.13 data → v1.5.21 → this build |
| Four waiting states | Removed | AC-005 | Features answer from the first request; their tests removed (implementation) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Registry, runner inputs, capability readiness, four feature gates | Unit suite (IMP-02, IMP-19) | Fixtures are in today's shape | Upgrade of released-build data |
| API / transport / contract | Yes | Data-migration GraphQL; removed refusal codes (GraphQL, REST, WebSocket) | E2E (IMP-06, IMP-19) | A ledger a released build wrote | Built server on upgraded data |
| Frontend component / state | Yes (small) | Node identity probe, node error texts | Web specs and two probes (IMP-08, 17, 19) | The web app on an upgraded node | Browser on the built server |
| Browser integration / user journey | Yes | Pages that had a waiting state | Node vocabulary and skill-removal probes | Projects, providers, Memory Sync, Settings on real upgraded data | Browser journey |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | As "Browser integration" | As above | As above | Browser journey |
| Desktop shell / Electron | No | Only a test changed under `electron/nodeAccess` | IMP-08 | — | — |
| Process / lifecycle | Yes | Server and standalone-host start: migrate → readiness → listen | IMP-06 startup E2E, IMP-09 | Standalone host start on a new folder; start on released data | Built server and built host |
| Persisted-data transition | Yes (main risk) | 72 migrations removed; 10 stay | Ten upgrade tests (IMP-05), short folders (IMP-16) | No current reader needs a removed one, on real released data | Released v1.5.14, v1.5.12, v1.5.21 builds |
| Worker / queue / distributed coordination | Yes | Peer relay and remote-collaboration refusals | Unit tests | Two real nodes: pair, delegate, sync | Two built servers |
| External integration | No | Model providers are not changed | — | — | Scripted model is enough |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations`
- Project type and runtime stack: pnpm monorepo; Fastify + GraphQL + Prisma/SQLite server, Nuxt web, Electron. Node 22.23.1, pnpm 10.28.2.
- Testing guideline: `TESTING.md` (root); test map `TEST-CATALOG.md`.
- Conflicting or unclear project instructions: `None` found so far.
- Changed build-input paths: web `package.json` (scripts only) and the server migration registry. Fresh-start build ran in IMP-13 (`b7ab937230`); no build input changed after it (`git diff --name-only b7ab937230..05247db94d` over manifests, lockfile, compiler configuration, workflows and scripts: empty), so REU-06 reuses it.
- Required environment variables or secrets available: `N/A` (no live provider; no keys needed).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md` | Repository rules | Design, testing, release files; keys only through the test vault (not needed here) |
| `TESTING.md` | Test layers and rules | E2E under `env -i` with temporary HOME; one heavy run at a time, no load wait loops; upgrades on small synthesized data or released-build data in test-owned folders; never the user's app or data; built `dist/app.js` needs its real path; browser probes own their stack |
| `TEST-CATALOG.md` | Groups | Kinds 3, 6, 9 apply |
| `tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` | Released-build upgrade pattern | `builtFileSetting`, scripted LM Studio stand-in, released build writes, this build starts on the same data root |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| This build's server | worktree | `pnpm -C autobyteus-server-ts build`; tests spawn `dist/app.js` | Own data root, free port | `GET /rest/health` | SIGTERM; data root removed |
| Released builds v1.5.14, v1.5.12, v1.5.21 | `/private/tmp/api204/<tag>` (new folders, `git archive` of the tag) | `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts build` | No change to the shared repository's worktrees | Build exit 0 | Folders removed after the round |
| Scripted model | test process | Local HTTP stand-in (LM Studio and OpenAI-compatible) | Test-owned | — | Closed by the test |
| Web frontend | worktree `autobyteus-web` | Nuxt dev server on a free port, proxy to the test node with its owner credential | TESTING.md "Browser probes" | Page loads | Process killed, browser tab closed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| v1.5.14 data folder | The released v1.5.14 server itself, driven through its GraphQL and WebSocket | Temporary folders only; made-up names; `env -i` | Removed after the run |
| Ledger with a FAILED removed migration | SQL update of two ledger rows the v1.5.14 build wrote | Test-owned database only | With the data folder |
| Pre-v1.5.13 data | Released v1.5.12 server | Same | Same |
| Custom provider key | Made-up string | Never a real key | With the data folder |

## Persisted Data Transition Coverage Basis

- Approved decision: the removed migrations are retired; data from v1.5.14 or later is `Directly Usable`
  by current readers after the ten kept migrations; older data needs v1.5.21 first.
- References: `design-spec.md` (data contract removals), `implementation-handoff.md` (Persisted Data Transition Check).
- Representative data: written by released builds (E2E-01, E2E-02, E2E-03), not by current fixtures.
- Evidence planned: ledger, lists, histories and continued work before and after the update.
- Migration-specific recovery: none added by this ticket. The kept ten have their own tests (IMP-05, IMP-16).
- Upstream ambiguity: none.

## Independent Group Pick

Order deviation: I had already read the handoff's Test Impact Plan when I made this pick, so it is not
independent in the sense the rule intends.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| migrations | 72 migrations removed | 9, 6 |
| server-lifecycle | start-up readiness changed | 9 |
| projects | `assertMigrated` gate removed | 9, 3 |
| remote-collaboration | node identity state and refusal code removed | 9, 3 |
| remote-access, node-access | node identity service, refusal | 3 |
| memory-sync, memory | Memory Sync state removed; explorer source service | 3 |
| llm-providers | custom provider state removed | 3 |
| token-usage | readiness and a prerequisite changed | 3 |
| app-runtime, app-config | standalone host readiness | 9 |
| run-history, teams, orgs, collaboration, context-files | readers of data the removed migrations converted | 6 |
| web-shell | node texts | 3 |
| build-release, others | release test; always | — |

Union after the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| All groups above | Both (app-config, remote-access, node-access, memory-sync: both) | Reused results where code is unchanged; new cases for the released-build upgrade, standalone host, two nodes and web |
| runtime-switch, computers, workspaces, skills | Implementation only | Their changed tests ran (IMP-02, IMP-06, IMP-17, IMP-19); reused. The change removes no behavior of theirs beyond those |
| app-catalog | Implementation only | A config fake changed; ran in IMP-02; reused |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/app-data-migrations/**` (ten kept) and their E2E | Each kept migration upgrades its data | AC-004 | Still Valid | IMP-05, IMP-16, IMP-02 | Reuse |
| `tests/unit/**` | Current readers and gates | AC-005 | Still Valid | IMP-02, IMP-19 | Reuse |
| `tests/e2e/app-data-migrations/token-usage-earlier-usage-startup.e2e.test.ts`, `tests/e2e/startup/data-folder-state-locations.e2e.test.ts` | Start-up paths | AC-004, AC-005 | Still Valid | IMP-06 | Reuse |
| `tests/e2e/runtime/context-files/**` | Team attachments | AC-009 | Still Valid | IMP-15 | Reuse |
| `tests/e2e/remote-collaboration/**`, `tests/e2e/memory-sync/**` | Two nodes on this build | AC-005 | Still Valid | Only `peer-host-refused` and `memory-sync-api` ran (IMP-06) | Run the rest (E2E-05) |
| `tests/integration/**` | Server integration | AC-005 | Still Valid | Only two files ran (IMP-06); shared setup `tests/setup/prisma-env.ts` changed | Run the suite once (INT-01) |
| `tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts` | Upgrade from a released build to this one, for one migration | AC-004 | Out Of Scope (gated, one migration) | — | None |
| No test | Data of the oldest supported version works on this build | AC-003 | Missing | Search of `tests/e2e/app-data-migrations` | Add (E2E-01) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-005 (types) | No user sequence | Typecheck | Reused | IMP-19 server typecheck, IMP-03 web typecheck | Sources they read are unchanged since |
| REU-02 | AC-001, AC-004, AC-005, AC-006 | No user sequence | Server unit and migration tests | Reused | IMP-02, IMP-19 | IMP-19 reran the files touched by the last commit |
| REU-03 | AC-004, AC-009 | No user sequence | Server E2E on the built server | Reused | IMP-06, IMP-15, IMP-16, IMP-19 | No product code they drive changed after them |
| REU-04 | AC-002 (server) | UC-001, as written | Built server, empty folder | Reused | IMP-09 | Start-up and migrations unchanged since |
| REU-05 | AC-005 (web) | No user sequence | Web specs, guards, two browser probes | Reused | IMP-08, IMP-17, IMP-19 | Web sources unchanged since |
| REU-06 | Fresh-start build | No user sequence | Release build from a clean checkout | Reused | IMP-13 | No build input changed after it |
| REV-01 | AC-008 | No user sequence | Documents and release notes | Review | Read `RELEASE.md` and `release-notes.md` | AC-008 asks for a review |
| GATE-01 | Repository gates | No user sequence | Module cycles, test catalog, hygiene, licensing | Existing Test | `pnpm check:module-cycles --ticket`, `check:test-catalog`, two scripts | TESTING.md asks for it at API/E2E |
| INT-01 | AC-005 | No user sequence | Server integration suite | Existing Test | `test:integration:prepare`, `test:integration` | Shared test setup changed; two of 127 files ran |
| E2E-01 | UC-002; AC-001, AC-003, AC-005 (peers) | UC-002, as written | Released v1.5.14 data → this build | Durable | New gated E2E: v1.5.14 writes on two paired nodes (agent run, Team, Org, delegated runs local and remote, Project with Task, custom provider, token usage, Memory Sync both ways); stop; this build on the same folders; compare, open, continue, pair again, delegate, sync; second start | The oldest-supported promise needs a repeatable check |
| E2E-02 | UC-003; AC-006 | Passed | Data-migration GraphQL on the upgraded ledger | Durable (in the E2E-01 file) | Two removed ledger rows set to `SUCCEEDED_WITH_WARNINGS` and `FAILED`; list; retry; compare Team history | AC-006 names this ledger |
| E2E-03 | UC-004; AC-007 | UC-004, as written | Released v1.5.12 → v1.5.21 → this build | Temporary Probe | v1.5.12 writes agent run, Team, Org, delegated runs; start v1.5.21 once; start this build; list, open, continue | Both old builds are frozen; nothing to keep running |
| E2E-04 | UC-001; AC-002 (standalone host) | UC-001, as written | Built standalone application host | Temporary Probe | New folder; start host; read ledger; run an application agent; restart; compare ledger and conversation | One-time proof; the host has no Projects API |
| E2E-05 | UC-002, UC-001; AC-005 | No user sequence | Two-node suites on this build | Existing Test | `tests/e2e/remote-collaboration/`, `tests/e2e/memory-sync/`, `projects-graphql` under `env -i` with the scripted AGY gate | Only two of these files ran |
| WEB-01 | UC-002, UC-003; AC-005 (web app), AC-006 | Passed | Web app on the upgraded node | Journey | Browser: Settings (data upgrades, nodes, Memory Sync, providers), Projects, an old run | Needs a person's view once |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E2E-02 | A node on v1.5.14 or later has a removed migration recorded as failed or with warnings; he updates; he opens Settings; a window opened before the update still offers Retry and he presses it | A user with older history; he updates and looks at his data upgrades | One: the old migration had failed on his data (AC-006 names it) | The two ledger statuses are written by SQL instead of being produced by broken old data | Passed | — |
| WEB-01 | He updates the node, opens the app, looks at his settings, Projects and an old run | Every user after an update | None | Nothing held | Passed | — |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| E2E-01, E2E-02 | `autobyteus-server-ts/tests/e2e/app-data-migrations/oldest-supported-version-upgrade.e2e.test.ts` (gated: a released v1.5.14 build) | The product now promises a direct update from v1.5.14; later changes to stored data need this check |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None. The implementation removed the tests of the retired migrations; the code review checked them.

## Desktop Application Validation Plan

- Desktop framework: Electron; no shell behavior changed.
- Web-equivalent behavior: pages in WEB-01, served by a Nuxt dev server against a test-owned built node.
- The user's running app and data are not touched.

## Live Environment And Fixture Plan

- Startup order: build the released servers; run E2E-01/02 (keeps its data folders for WEB-01); E2E-03; E2E-04; E2E-05; INT-01. One heavy run at a time.
- Environment: `env -i` with `PATH`, temporary `HOME`, `TMPDIR` and each test's own gate.
- Health: `GET /rest/health`.
- Evidence: test output with receipts (ledger rows, lists before and after), DOM and screenshots for WEB-01.
- Cleanup: every spawned process stopped; temporary folders under `/private/tmp/api204*` removed.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Update of a v1.5.14 standalone application host folder | No criterion asks for it; same runner, registry and writers as the server; its application-folder move is covered by IMP-16 | Low | No | None |
| An older node (< this build) paired with an updated one | Follows from the approved cut (handoff Known Risks) | Low | No | None |
| The user's own nodes and data | Never used (TESTING.md) | — | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added: `Yes` (one gated E2E file)
- Reroute Required Before Validation Execution: `No`
- Notes: the released-build upgrade (E2E-01) is the critical case.
