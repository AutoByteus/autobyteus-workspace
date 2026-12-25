# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002, approved baseline SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (`Small` / `Low`)
- Supplemental Task Artifacts: `solution-handoff.md`, `probes/app-run-status-repro.mjs`, `probes/app-run-status-end-reopen.mjs`, `evidence/`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable` (direct route)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (after the first completed result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation complete (IR-001); the Solution Designer asked on 2026-12-25 to continue the round
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

All paths without a folder are in this ticket folder. Code under test: branch `codex/autobyteus-69-app-run-status`, head `f1fa395666` (last source commit `fb933883d7`, comment only; fix `c2a7a99784`), base `6a569d8bd7`.

## Current Requirement And Design Basis

An open run or Team shows its true status, with live updates, for as long as it is open, whether or not the run list holds it (REQ-001 to REQ-003). A run that really ended reads Offline, held or not (REQ-004). Listed rows, pending sends, delegated and new runs are treated as before (REQ-005). The change: `reconcileDiscoveredActiveRuns` (web) acts only on rows the list read holds. No server, stream, contract or stored-data change.

What the change newly leans on: an unlisted run has nothing but its own stream. Read in code for this round:

- A single run's stream retries a lost connection with no final give-up (1, 2, 4, 8, 16, then every 30 s) and at once on a page resume. Only close codes 4004, 4005 and a refused credential end it.
- A Team stream that reconnects to a stopped Team gets a stored snapshot with every member offline and `TEAM_RUN_LIFECYCLE is_active=false`. A refusal (4004) happens only for a damaged or half-migrated node.
- An application run's stream sends `offline` after a stop and follows restores; server unit tests pin this.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009
- Real-use scenarios added from investigating the implemented behavior: UOR-002 (a Team ends while its stream is down: D-2 removed the refresh's write for it), UOR-005 and UOR-006 (the other two ways an application run ends, UC-003), API-11 (a long node outage with an unlisted run open)
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected: the server dies without a word and the view must turn Offline from the list (not tested)

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002 | Changed | R1, R3 | Prove Running/Idle and live messages past four list reads (UOR-001) |
| UC-003 | Passing through (now the stream's only job for unlisted runs) | R7, R11 | Prove every way the run ends reads Offline (UOR-001, -002, -003, -005, -006) |
| UC-004 | Changed | R8 | Reopen working, and open an ended one (UOR-001) |
| UC-005 | Changed | R2, R10 | Team and member, stream down across list reads, end while down (UOR-002) |
| UC-006 | Changed | R4 | Real order: opened while listed, then pushed out (UOR-003) |
| UC-007, UC-008 | Passing through | R5, R6, unit specs | Listed row stopped elsewhere still reads Offline and closes (UOR-004); reuse R5, R6 |
| UC-009 | Passing through | unit specs | Reuse the specs |
| Phone (`/mobile`), same store | Passing through | code read | Existing phone cases on the production bundle |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No (now relied on more) | stream end status | server unit tests | none found | covered by the journeys |
| Frontend component / state | Yes | the refresh rule in the run history store | new unit spec, updated spec | specs double the stream stores | browser journeys |
| Browser integration / user journey | Yes | open run view and its stream across list reads | none durable | real node, application, streams | browser probe on a real node |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | same web code | as above | none beyond the browser's | browser probe |
| Desktop shell / Electron-specific | No | — | — | — | — |
| Process / lifecycle | Indirectly | node restart, connection loss | scheduler unit tests | recovery delay for an unlisted run | timed restart |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-69-app-run-status`
- Project type and runtime stack: pnpm workspace; Nuxt web app, Node 22 server, Electron shell
- Project testing guideline: `TESTING.md` (root). No closer `TESTING*.md`. Also `AGENTS.md`, `autobyteus-web/AGENTS.md`, `TEST-CATALOG.md`
- Conflicting or unclear instructions: `TESTING.md` rule 9 (fix a small base failure in the branch) against the team's rule (record it as urgent and go on); the team's rule is followed, as implementation did (FU-003, FU-004)
- Changed build-input paths: `None` (web stores, docs, one test-only fixture and probe, a `test:*` script line)
- Required secrets: `N/A` (scripted runtime, no model, no key)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, probes, safety | renderer/store behavior: web specs and a browser probe; phone bundle for shared renderer behavior; `env -i` with scratch `HOME`; probes own their stack and fail on browser errors |
| `TEST-CATALOG.md` | group pick | a new test goes into its group's folder; `pnpm check:test-catalog` |
| `autobyteus-web/package.json` | scripts | probes start through `test:e2e:<name>` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built node | `autobyteus-server-ts` | `node dist/app.js` (built today in this worktree) | own data root, free port, owner credential | `/rest/health` | the probe ends its process group |
| Web app | `autobyteus-web` | `pnpm dev` | free port, dev proxy adds the credential | `GET /applications` | same |
| Browser | — | `/usr/bin/google-chrome` headless | fresh context | — | `browser.close()` |
| Agent runtime | — | `tests/fixtures/agy-failure-cli.mjs` | scripted; `HOLD_TURN` keeps a turn working | — | ends with the node |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Test application with a single agent and a Team | `tests/fixtures/application-configuration/build-package.mjs` (`agent: true`), plus one added query that calls the SDK's `agentExecution.terminate` | made-up application | removed with the probe's temp root |
| User runs | public GraphQL and `/ws/agent` | probe-owned node only | same |

## Independent Group Pick

Picked before reading the implementation handoff's Test Impact Plan, from the diff `6a569d8bd7..f1fa395666` (web stores) and `TEST-CATALOG.md`, rule 4 "Run status, turn ends, stop or failure".

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `run-history` | Owns the run list and its refresh, where the rule changed | Run status |
| `streaming` | An unlisted run now relies on its own stream for status, end and reconnection | Run status |
| `agent-runs` | Single agent runs: status while working and after the end | Run status |
| `teams` | The Team loop changed too (D-2) | Run status |
| `collaboration` | The delegated-run exception sits in the same loop; its spec changed | Run status |
| `orgs` | Named by rule 4; web Org specs drive the same history store | Run status |
| `app-pages` | The reported journey opens an application's run from its Agent activity | — |
| `phone` | `/mobile` uses the same history store and refresh | Run status |
| `conversation-view` | Named by rule 4; new messages must appear (AC-002) | Run status |
| `app-runtime` | Named by rule 4; only server tests, no server file changed: not run | Run status |
| `others` | Every ticket | — |

Server folders of these groups exercise no changed code, so only their web tests are selected.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `run-history`, `collaboration`, `agent-runs`, `streaming`, `teams`, `orgs`, `conversation-view`, `others` | Both | Reuse the web suite result (API-02); new journey probe in `run-history` |
| `phone` | Both | Reuse the web specs; run phone cases (API-13) |
| `app-runtime` | Both | Not run (server only, unchanged) |
| `app-pages` | API/E2E only | Its web specs ran inside the whole web suite (API-02); the Agent activity path is driven by the new probe |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/stores/__tests__/run-history/runHistoryReconcileUnlistedRuns.spec.ts` | unlisted rows keep status and stream; listed inactive read Offline or Error | AC-001, 006, 008, 009 | `Still Valid` | fails on base (IMP-01) | keep |
| `.../collaboration/delegatedRunsNotListed.spec.ts` | delegated and unlisted own runs are left alone | REQ-001, UC-009 | `Still Valid` | updated in IR-001 | keep |
| `.../run-history/runHistoryReconcileActivationPending.spec.ts` | a pending send's listed row is left alone | AC-009 | `Still Valid` | listed rows | keep |
| `autobyteus-server-ts/tests/unit/services/agent-streaming/streaming/agent-stream-handler-follow.test.ts` | a stream reports stop and follows restore, application runs included | UC-003 | `Still Valid` | the guarantee the web now relies on | keep |
| `.../agent-streaming/app-runtime/application-run-status-sd01.test.ts` | the studio view gets an application run's status, offline once stopped | UC-003 | `Still Valid` | read | keep |
| `autobyteus-web/tests/e2e/run-history/large-runs-load-less-cases.mjs` | the refresh opens listed active Teams | AC-009 | `Still Valid` | read; concerns listed rows | none |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` MSP-02, MSP-12, MSP-20 | phone list reads: dots follow the history poll, poll only on the list, stop shows Offline | REQ-005 | `Still Valid` | shared refresh | run |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | test application | — | `Needs Update` | no query ends a run | add `stopProbeBinding` |

No durable browser coverage opens an unlisted run. Decision: `Add Durable Coverage`. The defect passed every earlier layer (a unit spec even pinned it), and the guarantee spans the node's list filtering, the page's refresh and the run's stream.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, 006 | No user sequence | store rule | `Reused` | IMP-01 | new spec fails on base; source unchanged since except a comment |
| API-02 | AC-008, 009 | No user sequence | web specs | `Reused` | IMP-03, IMP-08 | ran on the fix tree and `fb933883d7`; no code changed after |
| API-03 | — | No user sequence | typechecks, guards, `others` | `Reused` | IMP-04, IMP-06 | same; my additions are not type-checked |
| API-04 | AC-007, 009 (listed controls) | UC-007, as written | listed working runs | `Reused` | IMP-05 R5, R6 | unchanged code path; only a comment since |
| UOR-001 | UC-001 to 004; AC-001 to 004 | Passed | application agent, real node and browser | `Durable` | new probe | |
| UOR-002 | UC-005, 003; AC-005, 006 | Passed | application Team | `Durable` | new probe | |
| UOR-003 | UC-006, 003; AC-007 | Passed | user's own run | `Durable` | new probe | |
| UOR-004 | UC-007; AC-008 | UC-007, as written | listed run stopped elsewhere | `Durable` | new probe | |
| UOR-005 | UC-003; AC-003 | UC-003, as written | row Stop on an unlisted application run | `Durable` | new probe | |
| UOR-006 | UC-003; AC-003 | UC-003, as written | the user stops the application | `Durable` | new probe | |
| API-10 | AC-001 to 007 | No user sequence | the probe on the base source | `Temporary Probe` | the three store files at `6a569d8bd7`, run the probe, restore | shows the durable test catches the original fault; a one-time check |
| API-11 | UC-001 | Passed | node away for a minute, unlisted run open | `Temporary Probe` | restart the node after 60 s down; time until the view shows the node's state | a measurement of a fixed schedule, too slow to keep |
| API-13 | REQ-005 (phone) | No user sequence | production phone bundle | `Existing Test` | `build:mobile-web`, `test:e2e:mobile-shell --cases=MSP-02,MSP-12,MSP-20` | |
| API-14 | — | No user sequence | repository gates | `Existing Test` | `check:test-catalog`, hygiene, licensing, `check:module-cycles --ticket`, secret gate | on my commit |
| API-15 | — | No user sequence | the new probe itself | `Temporary Probe` | refused output folder, empty case filter, Ctrl+C during a case | added during execution: the durable probe must clean up when it fails or is interrupted |
| API-16 | — | No user sequence | server E2E on the changed fixture | `Existing Test` | `vitest run` on `application-run-deletion` and `application-run-control` E2E | added during execution: many server tests build the fixture that gained a query |

- Test progress log needed: `Yes`
- As executed, API-11 killed the node and kept it down 90 s, and added a run with the run listed for comparison (the report's deviations).

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| UOR-001 | An application starts its agent; the user opens it from Agent activity and leaves it open; the application sends a follow-up; the user visits another page and returns; the application stops its run; the user opens the ended run | The user watching his application work; the application does its job | none | waits for four list reads each time, as real use does | Passed | |
| UOR-002 | An application's Team works and the user has it open; the Team's connection drops while the page can still read the list; the application stops the Team meanwhile; the connection returns | A blip or a node restart is normal; after a longer one the list answers before the stream retries (up to 30 s apart); applications stop finished Teams | one: the Team ends during the loss | refuses the Team socket for four list reads (about 20 s), within the real retry wait | Passed | |
| UOR-003 | The user's working-then-idle run is open; six more runs of that agent start in that folder; he types a follow-up in the open view; later the run is stopped from another window | A scheduled or often delegated agent; he keeps watching and answering | none | nothing held | Passed | |
| API-11 | The node goes away (a crash, an update) while an application's working agent is open, and comes back | The user's node | none | node killed and kept down 90 s, so the stream's retry is at its longest step | Passed | |

No phone case is added: the phone reads the complete history, cannot open an application's run while the setting is off, and reads the list only on its list screen, so an unlisted open run is reachable there only through a desktop setting change followed by a browser Forward. That sequence fails the reality check.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| UOR-001 to UOR-006 | `autobyteus-web/tests/e2e/run-history/unlisted-open-run-probe.mjs` (`test:e2e:unlisted-open-run`) | the only check that drives list filtering, refresh and stream together |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| UOR-001, UOR-002 | `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | add query `stopProbeBinding` calling `agentExecution.terminate` | additive |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron
- Instructions used: `TESTING.md`
- Web-equivalent behavior: all of it (stores, streams, views)
- Shell-specific or lifecycle behavior: none changed
- Chosen approach: browser probe on a real built node; no isolated desktop instance, because nothing shell-specific is involved (and this host lacks the C toolchain to package one)
- Server/frontend setup: built node plus Nuxt dev server, probe-owned
- How the run avoids disturbing a running desktop application: own ports, data root, `HOME`, headless browser

## Live Environment And Fixture Plan

- Startup order: node, application import and ensure-ready, web app, browser
- Environment: `env -i`, Node 22.23.2, scratch `HOME` and `TMPDIR`
- Evidence: per-case JSON with status samples, list reads counted from the page's own requests, stream open/close events, screenshots
- Owned processes and temporary state: removed by the probe; cleanup receipt in its result

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Packaged desktop app | renderer-only change, same web code | low | No | none |
| Real providers | the rule does not depend on a runtime | none material | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Notes: `origin/personal` is at `5e77d09f71`, not merged here; the only file changed on both sides is `autobyteus-web/docs/applications.md`, and nothing incoming is under `autobyteus-web/stores` or `services`. My probe adds a second one, the `test:*` line in `autobyteus-web/package.json`.
