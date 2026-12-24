# API/E2E Coverage Investigation: token-area-per-provider (autobyteus-687)

The plan. Results are in `api-e2e-execution-coverage-report.md`.

## Round 3: What Is Planned

Trigger: a check before the beta tag failed on the merged code `5aba31aaea` (delivery, `evidence/delivery/release-smoke-failure.txt`). `grok-build-real-versions.e2e.test.ts` still wants no call count for Grok 2.x. REQ-030 and AC-028 want the calls counted that Grok's turn report names. The question first: is the product right? Then the tests follow.

**What the search showed.** Two things that this ticket changed made tests untrue, and both had stayed unseen because the files need a gate to run:

1. *The count of Grok 2.x* (REQ-030): the file that failed, its helper `grok-release-turn.ts` (also used by the signed-in check before a tag) and `grok-build-live-runtime.e2e.test.ts`.
2. *The page's usage event* (data contract C-5) carries only the run, whether it is a call, its speed and the run's summary. Seven more gated files still read the fields of the single report from it, and no document named them: `token-meter-tps-live`, `claude-prompt-cache-ttl-live`, `deepseek-harness-live`, `deepseek-harness-scripted-provider` (log only), `codex-login-token-relay-docker` (log only), `autobyteus-native-long-turn-live-built-server`, `autobyteus-native-output-limit-recovery-live`.

**My own miss.** Rounds 1 and 2 repeated the handoff's sentence that the unrun live suites "need the founder's approval" without checking it file by file. `grok-build-real-versions` uses the real Grok programs with a model of its own on this computer: no account, no cost. It could have run in round 1.

**Each file named in that sentence, checked:**

| File | What it uses | Needs the founder? |
| --- | --- | --- |
| `grok-build-real-versions` | Public Grok programs, local stand-in model, own homes | No: API-41 |
| `grok-build-live-runtime` | His Grok subscription | Yes |
| `token-usage-runtime-graphql` | LM Studio for one of its cases; his Codex and Claude logins for the others | Yes, but for the LM Studio case. That one is free; LM Studio does not run on this computer now, and it is his app |
| `codex-compaction-token-reading` | His Codex quota | Yes |
| `autobyteus-compaction-token-reading-live` | DeepSeek key, or LM Studio | Yes; with LM Studio free, as above |
| `autobyteus-compaction-cache-reuse-live`, `autobyteus-anthropic-prompt-caching-live`, `autobyteus-claude-5-5-live` | Anthropic or Vertex keys | Yes |

**Not found outdated:** the unit, replay and migration tests that name Grok's calls, and `workspace-skill-links-live` (part of the smoke check, passed).

Of the seven files of point 2, only `deepseek-harness-scripted-provider` needs no account: API-42. `token-meter-tps-live` can run against the repository's scripted Antigravity program: API-43.

## Round 2: What Is Planned

Trigger: CRR-004 (pass) on IR-003, which corrects API-F-001 and API-F-002. Basis: SR-023, DEC-030. Commit under test: `5233050c71` (code `200e79806a`); base unchanged, no merge since round 1.

What changed: a run's row stores how many of its tokens have no price; a daily row works it out; the page shows the count, or "part has no price" where nobody knows it. The SQL step, the migration, figures, GraphQL, live message, Token tab and Token Statistics are touched.

| Case ID | In Round 2 | Why |
| --- | --- | --- |
| API-20 | Run again first, on new data from the released app | It failed. Its data folder of round 1 lacks the new column |
| API-24 | New: earlier usage of a run whose model was changed, then more calls | DEC-030, seen in a running app; the review names the run card as not seen |
| API-15, API-16 | Run: the engineer wrote these tests with the fix (paths below); I run them and check that they fail without it | They guard the two findings |
| API-11, API-12, API-14 | Run again | They go through the changed fold, migration and figures |
| API-40 | Run again | `prisma/**`, `generated/**` and contract packages changed |
| API-13 | Run again | Its seed and its checks changed |
| API-01, API-02, API-03 | Reused, with the engineer's results of IR-003 | They ran on the code of `200e79806a` or on `7b70bd37af`, after which only tests changed |
| API-10, API-21, API-22, API-23 | Round 1 results stay | The change adds one figure; server stop, reconnect, notices, number formats and keys are not touched. New calls that reach an open page are seen again in API-20 |

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-023); data contract: `data-contract.md`
- Investigation Notes: `investigation-notes.md`; Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-023)
- Supplemental Task Artifacts: UI design, `/Users/normy/autobyteus_org/autobyteus-web-design`, commit `6d1adf32`, `tickets/done/token-area-687/`
- Design Review Report: `design-review-report.md` (ARCH-REV-004); record: `architecture-review-revision-record.md`
- Implementation Handoff / Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-003)
- Code Review Report / Record: `code-review-report.md`, `code-review-revision-record.md` (CRR-004, pass)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`; current ID `API-REV-002`
- Current Investigation Round: 2. Trigger: CRR-004. Prior: round 1 (CRR-002), this document
- Commit under test: `5233050c71` (code `200e79806a`), base merged `13324d3376`. Round 1: `cbac7983b4`

## Current Requirement And Design Basis

A run's usage is kept per runtime model, with who paid it and with which key. The server makes every sum; a page only shows it and reads again when told. Token Statistics counts by the days of use. Usage from before the update becomes one row of its run, unchanged.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009
- Real-use scenarios added: updating the released app that people have today (1.5.21-beta.3) and looking for the expensive run (API-20); a run that changes from one key to another (API-14); a page that loses its connection while a Team works (API-21)
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected: none listed

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | REQ-001 to 004; AC-001 to 003 | Rows of a real run on several runtimes, live and after a restart |
| UC-002 | Changed | REQ-005, 006; AC-004, 005 | Real Team with a delegated copy; notice over the real socket; sums |
| UC-003 | Changed | REQ-007, 031; AC-006, 029 | Real Key Vault keys: named, renamed, removed |
| UC-004 | Changed | REQ-008, 009, 030; AC-007, 008, 028 | Price and fold tests (deterministic); the live path once |
| UC-005 | Changed | REQ-010, 011; AC-009, 010 | Statistics in a running app, sort by Est. cost included |
| UC-006 | Refactored | R-1 to R-5; AC-012 | Existing suites; unused operations gone |
| UC-007 | Changed | REQ-015; AC-014 | Store tests for the four orders; both real streams once |
| UC-008 | Changed | REQ-016; AC-015 | A real lost connection in a browser |
| UC-009 | Changed (text) | REQ-017; AC-016 | Panel tests; the compaction itself is not changed |
| Stored data (M-1) | Changed | Contract § 4 | Shapes 1 to 14 by tests; a real update from the released app |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By It | Candidate Broader Validation |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Fold, billing, prices, figures | Unit, integration | None material | - |
| API / transport / contract | Yes | GraphQL, live event, `RUN_USAGE_CHANGED` | In-process GraphQL e2e; the notice only with a made-up directory | The notice from a real run over `/ws/run-status`, then the sum it points to | API-14 (new e2e) |
| Frontend component / state | Yes | Store, scope, tables | Component and store specs | Sort by Est. cost never seen in an app | API-13, API-20 |
| Browser integration / user journey | Yes | Token tab, Token Statistics | Statistics probe (seeded) | Team table while a copy works; reconnect | API-21 |
| Authentication / permissions | No | - | - | - | - |
| Desktop renderer | Yes | The same pages in the packaged app | None | Packaged bundle, update from the release | API-20 |
| Desktop shell | No | No Electron main or preload file changed | - | - | - |
| Process / lifecycle | Yes | New step at server start; readiness | Four shapes through a real start | `server-lifecycle` e2e files not run | API-10, API-12 |
| Persisted-data transition | Yes | SQL step and app-data step | 15 cases and a real start | Data that a released app really wrote | API-20 |
| Worker / distributed | No | Peer usage stays on its node, as before | - | - | - |
| External integration | Yes | What each runtime reports | Recorded frames | Real programs without an account: API-41, 42. With an account or a paid model: not without the founder's approval | API-41, API-42 |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider`. All runs are in my own fresh clone, `/private/tmp/api687/clone`, at the commit under test
- Stack: pnpm monorepo; server (Vitest, Prisma, SQLite), web (Nuxt, Electron), Node 22
- Testing guideline: `TESTING.md`; `TEST-CATALOG.md`; `docs/isolated-app-instances.md`
- Conflicting instructions: none
- Changed build inputs: three contract packages (`src`, `dist`), `autobyteus-server-ts/prisma/**`, `autobyteus-web/generated/graphql.ts`, both `typecheck-baseline.json`. So the fresh-start build is needed: API-40
- Environment variables or secrets available: `N/A`, none used; all keys are made up

| Instruction / Configuration Path | Purpose | What Was Learned |
| --- | --- | --- |
| `TESTING.md` | Layers, environment, load | `env -i` for every server; one heavy run at a time; build before suites that start `dist/app.js`; release build command |
| `.github/workflows/release-desktop.yml` | Release job order | Hygiene and licensing first, then install, build, verify steps |
| Reviewer's limits | This ticket | Made-up data only; no billed call or release |

| Component | Working Directory | Start | Readiness | Stop |
| --- | --- | --- | --- | --- |
| Server e2e | clone | `env -i … vitest run <file>` | Vitest | Ends itself |
| Statistics probe | clone | `node autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs` | Probe | Ends itself |
| Desktop app | clone | `pnpm --silent isolated-app start --app <app> --data-root <mine>` | JSON result | `isolated-app stop <id>` |

| Data / Identity | How It Is Made | Safety | Cleanup |
| --- | --- | --- | --- |
| Usage | Scripted Antigravity and Codex programs of the repository; a stand-in for the Anthropic address in the test process | No request leaves the computer | Temporary folders removed |
| Keys | Made-up values in a test Key Vault | Never real | Removed with the folder |

## Persisted Data Transition Coverage Basis

- Approved decision: `Migration Required`
- References: design spec, Migration Plan; handoff, Persisted Data Transition Check
- Existing data: made by the released app 1.5.21-beta.3 itself with scripted agents (API-20), and the made-up shapes 1 to 14 (Reused)
- Migration cases: completion, a failed first try and its retry, second start (Reused: API-02); real update (API-20)
- Ambiguity: none

## Independent Group Pick

I had already read the handoff when I made this pick, so it is less independent than the guideline asks. I made it from the changed files and the catalog.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `token-usage` | The feature | - |
| `migrations` | New SQL and app-data steps | 9 |
| `server-lifecycle` | Runs at start; readiness | 9 |
| `codex-runtime`, `claude-runtime`, `grok-runtime`, `antigravity-runtime`, `acp-runtime`, `autobyteus-runtime`, `deepseek-runtime` | What each reports and who paid | 3 |
| `runtime-management` | Codex account type | - |
| `collaboration`, `agent-runs`, `teams`, `orgs`, `run-history` | Delegation tree, run status, member summaries | 1, 3 |
| `streaming`, `stream-contracts` | Changed messages | 3 |
| `app-runtime` | Standalone application host: composition and start | 1, 9 |
| `projects`, `remote-collaboration` | Named by the catalog for changes at start | 9 |
| `node-access` | Key names, held keys | - |
| `llm-providers`, `ts-llm`, `ts-other` | Prices; vault client | - |
| `compaction` | Reads the summary | 3 |
| `settings`, `web-shell`, `phone` | Pages, texts, demo | - |
| `others` | Always | - |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `projects`, `remote-collaboration` | API/E2E only | The rule names them for startup tests. No test there reads usage, and the new step only adds tables and rows of token usage. A real start on old data is covered by API-10, API-12 and API-20. Nothing more is run |
| All others | Both | Unit, integration and web: Reused (API-01 to API-03). E2E files: API-10 to API-14 |

## Existing Durable Coverage Inventory

| Path / Test | Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Unit, integration and web tests of the handoff's plan | Rules of each owner | All | `Still Valid` | CRR-002 checked them by plan and placement | Reuse |
| `tests/e2e/token-usage/*` (13 files) | GraphQL over real storage | AC-001 to 010 | `Still Valid` | Adapted; read | Reuse; API-11 for one that was changed after the run |
| `tests/e2e/runtime/antigravity-runtime/agy-token-usage-transport`, `grok-runtime/grok-build-runtime-replay` | A runtime's usage through the real server | AC-006, 028 | `Still Valid` | Changed; no run recorded | Run: API-12 |
| `tests/e2e/run-history/open-task-tree-upgrade-startup`, `standalone-unreadable-tree-containment`; `tests/e2e/app-data-migrations/team-run-v1-production-upgrade` | Start on old data; sums with delegated runs | AC-003, 005 | `Still Valid` | Changed; no run recorded | Run: API-12 |
| `tests/e2e/shutdown/*`, `tests/e2e/startup/*` | Server start and stop | - | `Still Valid` | Not run | Run: API-10 |
| `autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs` | Token Statistics in a browser | AC-009 to 011 | `Needs Update` | It never clicks Est. cost, and its runs have no unknown billing | API-13 |
| Live suites of the handoff and the seven files of "Round 3" | Real programs, some with accounts | See "Round 3" | `Needs Update` where they read a count of 0 or a field that the page's event no longer has; else `Still Valid` | "Round 3", the two lists | API-41 to 43 run; the others need an account |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to 009 | No user sequence | Server unit and integration | `Reused` | Handoff rows of `e61f3bd83e`, `0cff88fece` and IR-002 | Later commits changed only the two split files, whose tests ran again, and web files |
| API-02 | AC-003; M-1 | No user sequence | Migration shapes, real start | `Reused` | Handoff, "Start of a server on old data" and migrations | No migration file changed since |
| API-03 | AC-001 to 016 | No user sequence | Web specs, guards | `Reused` | Handoff rows of `e61f3bd83e` and IR-002 | The fix's files were run again |
| API-10 | UC-001 | No user sequence | Server start and stop | `Existing Test` | The four `server-lifecycle` e2e files | Named open by the review |
| API-11 | AC-001 to 010 | No user sequence | GraphQL e2e, model speed transport | `Existing Test` | `tests/e2e/token-usage`, earlier-usage startup | Last run was before `0cff88fece`, which split Claude's session file |
| API-12 | AC-003, 005, 006, 028 | No user sequence | Changed e2e files without a recorded run | `Existing Test` | Five files of the inventory | Changed and never run |
| API-13 | UC-005, AC-009 to 011 | UC-005, as written | Browser, real server | `Durable` | Statistics probe, with Est. cost sorted in both directions over runs of every kind of money | Named open by the review |
| API-14 | UC-001 to 003; AC-001, 002, 004 to 006, 029 | Passed | Real server, sockets, Key Vault | `Durable` | New e2e: a Team told of its usage, a delegated copy on another runtime, a run that changes keys and runtimes | No test joins these parts |
| API-15 | UC-001, 003; AC-002 | As API-20 | Web component | `Existing Test` | `TokenUsageMeterPanel.spec`, `TokenUsageTaskStatisticsTable.spec`, `TokenUsageBreakdown.spec`, `TokenUsageTrendChart.spec`, `operationDocuments.spec`; again without the fix | Guards API-F-001; written by the engineer with the fix |
| API-16 | UC-001, 002, 005; AC-002, 004 | As API-20 | Server figures | `Existing Test` | `unit/token-usage/projections/unpriced-tokens`, `usage-figures`, migration test, repository integration; again without the fix | Guards API-F-002; written by the engineer with the fix |
| API-20 | UC-001, 003, 005; AC-002, 003, 009, 011, 013 in part | Passed | Packaged desktop app | `Journey` | Work in the released app, update to this build, open the old run and the old Team, sort Run details, work on | A packaged app and its update cannot be a repository test |
| API-24 | UC-001 to 003, 005; AC-002, 003; DEC-030 | Passed | Packaged app | `Journey` | In the released app one run works on a model without a price and then on one with a price; a Team member too. Update; look at the run card, the Team table, both pages of Token Statistics; go on in each; go on in another run on a second model | The only everyday way to a count that nobody knows |
| API-21 | UC-002, 007, 008; AC-004, 005, 014, 015 | Passed | Browser, real server | `Temporary Probe` | Team's Token tab open while a copy works; the connection is cut while the Team works and comes back | It needs a cut connection and a scripted Team; the rules have unit tests |
| API-22 | AC-011 | UC-005, as written | Browser | `Temporary Probe` | English app on a computer set to German: numbers of both pages | The specs cover the formatter |
| API-23 | AC-027 | No user sequence | Database, logs, answers | `Temporary Probe` | Search every output of API-14, 20 and 21 for the made-up key values, with a positive control | One-time scan |
| API-40 | Build inputs | No user sequence | Fresh-start build | `Temporary Probe` | Clone, frozen install, hygiene, licensing, macOS ARM64 build, verify steps | Release proof |
| API-41 | UC-001; REQ-030, AC-028, AC-006 | No user sequence | Real Grok 1.x and 2.x programs, real server, local stand-in model | `Existing Test` | `RUN_GROK_VERSIONS_E2E=1`, the whole file, before and after the correction, with a control whose count is wrong | The failed check before the tag |
| API-42 | AC-006 | No user sequence | Real `dsh` program, real server, scripted DeepSeek | `Existing Test` | `RUN_DEEPSEEK_HARNESS_SCRIPTED_E2E=1`, the whole file | Reads the usage event; needs no account; no recorded run in this ticket |
| API-43 | AC-006 | No user sequence | Real server, the repository's scripted Antigravity program | `Existing Test` | `token-meter-tps-live`, only its Antigravity cases, before and after the correction | Runs the corrected reading of a report without an account |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences | What The Test Holds Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-14 | A person works with a Team; a member delegates a Task to an agent on another runtime. Later he stops a run, chooses another key, continues, renames the old key and removes it | Somebody who moves from a company key to a private one; AC-029 names it | None | The models' answers are scripted. Nothing is held | `Passed` | - |
| API-20 | A person used the app before the update, updates, wants to know which run was expensive, and goes on in an old conversation | Everybody who updates | None | Agents' answers are scripted | `Passed` | - |
| API-24 | A person works with an agent on one model, stops it, chooses another model and goes on. Later he updates the app, opens the conversation and goes on | Everybody who tries a better or a cheaper model in a conversation; the app has a control for it | None: the first model had no price in the old version, as every Antigravity name with its effort | Agents' answers are scripted | `Passed` | - |
| API-21 | A person watches a Team's Token tab; the connection drops for some seconds while the Team works, and comes back | Laptop sleep, a node on another computer, a changed network | 1: the drop during work. AC-015 names it | The proxy keeps the connection cut for about 10 s, as a short sleep does | `Passed` | - |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why |
| --- | --- | --- |
| API-14 | `autobyteus-server-ts/tests/e2e/token-usage/run-usage-notice-and-keys.e2e.test.ts` | The notice, the sums and the key names meet only in a real server |

## Durable Coverage To Update

| Case ID | Existing Path | Required Update | Notes |
| --- | --- | --- | --- |
| API-13 | `autobyteus-web/tests/e2e/token-usage/token-statistics-ui-probe.mjs`, `autobyteus-web/tests/e2e/helpers/token-statistics-seed.mjs` | Runs with unknown billing; sort by Est. cost in both directions | Guards CR-687-001 in a running page |
| API-14 | `autobyteus-server-ts/tests/e2e/helpers/collaboration-root-harness.ts` | A test may prepare something before the server starts and close it after the server | The key test needs its Key Vault first; other users are unchanged |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Electron. Guideline: `TESTING.md`, `docs/isolated-app-instances.md`
- Web-equivalent behavior: Token tab, Token Statistics. Shell-specific: none changed; the packaged server's update of stored data is lifecycle
- Approach: the app of API-40, started as an isolated instance on my own data folder that the released app filled before. The installed app is only started from its place, with that folder; the user's app and data are not touched

## Not Tested / Infeasible / Deferred

| Behavior | Reason | Risk | Only The User? | Follow-Up |
| --- | --- | --- | --- | --- |
| Live suites that use an account or a paid key (list in "Round 3") | No billed call without the founder's approval | A real program could report usage in another form than the recordings | No | Named to delivery; no criterion depends on them |
| AC-013 | The criterion is the founder's own confirmation | - | Yes | Delivery |

## Ambiguities Or Reroute Triggers

- **API-F-002, `Design Impact`, round 1; decided and corrected in SR-023:** REQ-003 asks for "the tokens without a price stated as a count". The data contract (C-5) counts only the tokens of rows that have no price at all. When one runtime model has usage with and without a price, the count leaves the unpriced part out. DEC-030 decides it.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required: `No` (round 1: `Yes`, API-F-001 and API-F-002)
