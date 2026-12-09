# API/E2E Coverage Investigation — autobyteus-80

## Investigation Meta

- Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md` (SR-004 behavior, SR-006 Use Cases UC-001…UC-024)
- Investigation Notes: `.../investigation-notes.md`
- Solution Revision Record: `.../solution-revision-record.md` (SR-010)
- Design Spec (required on every route): `.../design-spec.md` (SR-010)
- Supplemental Task Artifacts: `.../use-case-spines.md`, `.../probes/` (SD-01, SD-02, `imp-aoc-application-runs-outside-collaboration.e2e.test.ts`), `.../follow-ups.md`
- Design Review Report: `.../design-review-report.md` (ARCH-REV-008 Pass)
- Architecture Review Revision Record: `.../architecture-review-revision-record.md`
- Implementation Handoff: `.../implementation-handoff.md` (IR-004)
- Implementation Revision Record: `.../implementation-revision-record.md`
- Code Review Report: `.../code-review-report.md` (CRR-005 Pass, score 10; CRR-003 had withdrawn CRR-002's Pass for CR-004, fixed by SR-011/IR-003; CR-005 fixed by IR-004)
- Code Review Revision Record: `.../code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `.../api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` (first round; `API-REV-001` when it completes)
- Current Investigation Round: 1 (updated for CRR-005 before any case ran on `db89ac26d3`)
- Trigger: Code Reviewer CRR-005 Pass (message from `/code_reviewer`, 2026-12-09), replacing CRR-002 and its CRR-003 withdrawal; this plan was first written on CRR-002 and updated for CRR-005
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file, round 1

Code under validation:
- Platform `/home/autobyteus/workspace/autobyteus-80`, branch `autobyteus-80-application-run-lifecycle`, base `1b9c6c9737`, code `db89ac26d3` (`205feeb698`, `a5be1f3131` add ticket docs only). Since IR-002 (`e7ebf6a440`): IR-003 moved the run's application-context parser and key to `agent-execution/domain/application-execution-context.ts` (imports only); IR-004 deletes journal events through the journal store's `deleteLaunchRequestJournalEvents` in the same transaction.
- Lead Radar `/home/autobyteus/workspace/autobyteus-lead-radar-80`, branch `autobyteus-80-delete-searches`, `932b5ca`.

## Current Requirement And Design Basis

- An application deletes a run it started through `agentExecution.delete(bindingId)`: an open binding is ended first, then the run (agent, or team with its members) is removed the way the user's delete removes a run (folder, history row, memory-search entry, ad-hoc Tasks), then the lookup rows, then the binding/member/journal rows, then the running-applications feed's `agentActivityRevision` changes. Unknown, repeated or another app's binding ID resolves and changes nothing (REQ-001, REQ-002, AC-005, AC-006).
- Lead Radar: Delete for every search status with a confirmation; the run goes first, then the search's rows in one transaction; a refusal leaves the search as it was and shows the message; a retry completes (REQ-003, REQ-004, AC-001…AC-004).
- An application's run shows its real status live in the run view, the Runs list row and the team view, and stays read-only; commands are refused with `RUN_OWNED_BY_APPLICATION` (REQ-005…REQ-007, AC-007…AC-009).
- The Runs list still refuses the user's delete of an installed app's run, naming the app (REQ-008, AC-010).
- One run machinery with two execution profiles (REQ-010, REQ-011): app runs keep their rules (app tools, no integrations, outside the node's collaboration, not reminded/resumed at restart, restored with the Application profile, teams keep their members), the user's runs are unchanged, the standalone host behaves the same (AC-012…AC-018).
- SDK: additive method, contract versions unchanged, docs (REQ-009, AC-011).
- Persisted data: `Not Affected` (no stored shape changes; deletion removes rows).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001…UC-024 (map in Planned Cases).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - RU-01: the user deletes a search whose run's folder cannot be removed (a storage refusal): the real "node fails the run deletion" path of AC-004, triggered through Lead Radar's Delete on a node that cannot remove the folder.
  - RU-02: the user has the run view of a search open while he deletes the search in Lead Radar (AC-005, "an open run view of it does not show it as running").
  - RU-03: Agent activity panel open in the studio while the app deletes a run: it re-reads (DS-006, `agentActivityRevision`).
  - RU-04: the user deletes a search twice in a row (a second click after a slow response or a page that has not re-read): the repeated delete resolves.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): a new web against an older node (S-08 / C-09).
- Not reachable for an application's run (recorded, not a gap): Lead Radar's refusal "a run it delegated to is still working" — application runs are never collaboration roots (REQ-010/011), so they cannot delegate; the refusal path is proven by the storage refusal (RU-01) and the existing unit tests with a failing context.

## Changed Behavior Summary

| UC ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 Lead Radar Delete | Added | REQ-003/004, DS-003 | Real-node cases per status + UI journey |
| UC-002 `agentExecution.delete` | Added | REQ-001/002, DS-004 | Real-node agent and team deletion, cross-app ID, idempotence |
| UC-003 refusal message | Changed | REQ-008 | Reused integration + existing e2e ARC-06 (whole E2E suite) |
| UC-004, UC-020, UC-021 status/live/read-only | Changed | REQ-005…007, DS-001/002/005 | Node transport cases on a real node + studio UI journey |
| UC-006…UC-019, UC-022, UC-024 one machinery | Changed (refactor) | REQ-010/011 | Reused unit/integration; whole server E2E; restart case; outside-collaboration e2e; standalone host |
| UC-023 user delete/archive | Preserved | — | Whole server E2E (archive/delete suites) |
| `agentActivityRevision` web store | Added | DS-006 | Reused web specs + UI journey |
| SDK contract type | Added | REQ-009 | Fresh-start SDK verify job |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | run manager profiles, deletion host, history removal, Lead Radar deletion service | unit/integration (IMP-05…11) | real worker, real folder removal, real Lead Radar database | built-node e2e |
| API / transport / contract | Yes | worker capability `delete`, agent/team stream sessions, `/ws/run-status`, feed revision | SD-01 unit with real manager, integration worker test | real WebSocket frames on a built node with a real app run | built-node e2e |
| Frontend component / state | Yes | running-applications store/feed revision; Lead Radar Delete button | web specs (IMP-02), IMP-09 static render | real confirm(), re-read, selection move; studio run view live | browser journey |
| Browser integration / user journey | Yes | Lead Radar page in the studio, studio run view, Agent activity | none | all of it | browser journey (studio web + real node) |
| Authentication / session / permissions | Yes (app isolation) | app may delete only its own bindings | integration | real two apps on one node | built-node e2e |
| Desktop renderer / web-equivalent UI | Yes | same as browser | — | — | browser journey proves the web boundary |
| Desktop shell / Electron-specific | No | no Electron change | — | packaging only through fresh-start job | fresh-start job |
| Process / lifecycle | Yes | restart with ATTACHED binding, binding recovery order, platform stop, standalone host | unit/integration | real restart of a built node | built-node e2e with restart |
| Persisted-data transition | No (Not Affected) | — | — | — | — |
| Worker / queue / distributed coordination | Yes | app worker ↔ node; peer messages to app runs | integration | real peer node | outside-collaboration e2e (AOC-04) |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/autobyteus-80` and `/home/autobyteus/workspace/autobyteus-lead-radar-80`
- Project type and runtime stack: pnpm monorepo (Node 22 server, Nuxt web, Electron), Lead Radar (npm, AutoByteus application)
- Project testing guideline path(s): `/home/autobyteus/workspace/autobyteus-80/TESTING.md`; `/home/autobyteus/workspace/autobyteus-lead-radar-80/TESTING.md`
- Conflicting, missing, or unclear project instructions: `pnpm` is reachable only through the corepack shim `/root/.autobyteus-e2e/bin/pnpm`; running as root (chmod-based cases need `setpriv` without `CAP_DAC_OVERRIDE`).
- Changed build-input paths: `autobyteus-application-sdk-contracts/src/index.ts` (contract/SDK package), `autobyteus-server-ts/typecheck-baseline.json` (shrinks only). Fresh-start cases FS-01 (desktop `build-linux-arm64` job) and FS-02 (application SDK `verify` job). Lead Radar: none of its build-input paths changed (`src/**`, `tests/**`, docs only).
- Required environment variables or secrets available: Yes (no provider key needed: scripted model, scripted AGY CLI, Tavily stand-in; Codex login only read by the node's readiness check).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` (platform) | layers, whole suites, fresh start, env rules | server E2E under `env -i`; whole suites once per ticket; both typechecks; fresh-start when SDK/contract packages change; one heavy run at a time |
| `autobyteus-lead-radar-80/TESTING.md` | Lead Radar real-node and browser suites | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=…`, `AUTOBYTEUS_WEB_DIR` for the browser suite; run the real-node file whole; real-node suite required for a `src/backend/` change |
| `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` | pattern for built-node app tests | `startBuiltTestServer`, configuration probe fixture, scripted AGY CLI |
| `AGENTS.md` | test vault rule | no keys from env/.env |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-80/autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build` | Node 22.23.5 | `dist/app.js` + bootstrap smoke | — |
| Built node per suite | test-owned temp root | harness (`startStudioNode` / `startBuiltTestServer`) | own port, `APP_ENV=test` | "Server listening" | suite stops it, removes folder |
| Lead Radar package | Lead Radar worktree | `npm run build` (devkit 0.1.2) | `dist/importable-package` | file present | untracked build output |
| Studio web | `autobyteus-80/autobyteus-web` | `nuxt dev` via Lead Radar `studio-web.ts` | one at a time | `/applications` answers | process group killed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Lead Radar searches in each status | scripted model + Tavily stand-in (`harness.ts`) | synthetic key per run | node folder removed |
| Two applications on one node | configuration probe fixture with two application IDs, new `deleteProbeBinding` query | — | runtime root removed |
| App team / agent runs | scripted AGY CLI (`agy-failure-cli.mjs`) | no model, no key | — |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/integration/application-orchestration/application-run-binding-deletion.integration.test.ts` | deletion order, idempotence, refusal | UC-002, AC-005, AC-006 | Still Valid | IMP-10 | Reuse |
| `tests/integration/application-backend/application-context-capabilities.integration.test.ts` | worker `delete` | UC-002 | Still Valid | IMP-06b | Rerun with the folder (AE-03) |
| `tests/unit/services/agent-streaming/application-run-status-sd01.test.ts` | SD-01 before/after with a real manager | AC-007 | Still Valid | IMP-10 | Reuse |
| `tests/e2e/applications/application-run-control.e2e.test.ts` (ARC-01…06) | app stop/feed/activity/refusal on a built node | AC-010, AC-013, UC-012 | Still Valid (changed 2 lines by this ticket) | — | Whole E2E suite (WS-01), again on `db89ac26d3` in WS-01e |
| `tests/e2e/applications/application-run-request.e2e.test.ts` | app run request text in activity/history | UC-006/007 preserved | Still Valid | — | WS-01 |
| Lead Radar `tests/search-deletion-service.test.ts` | AC-001…AC-004 with fake context | UC-001 | Still Valid | IMP-08 | Reuse |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts` | every Lead Radar journey on a real node | AC-012 (Lead Radar on the one machinery), QR-003 | Still Valid | not run on this branch | Run whole (API-80-08) |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` | setup page and results page in the studio web | AC-009 (page side) | Needs Update, outside this ticket: API-33/34/35/39 (and API-36 after them) use the studio's pre-autobyteus-732 Enter button and test ids, red on the base too | UI-80 run of the whole file | Extend with UI-80-01/02; fix only the shared `enterApplication` helper they need; the rest is urgent follow-up FU-012 |
| `probes/imp-aoc-application-runs-outside-collaboration.e2e.test.ts` (ticket) | REQ-011 on built nodes | AC-014 (recorder), AC-015 | Needs Update: its first run showed it read an earlier call's tool result (each model request repeats the history), so AOC-01's second check passed by accident and its control failed | WS-01e | Kept as `tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` with the tool-result reading fixed and a target check |
| web specs `runningApplicationsStore.spec.ts`, `runningApplicationsFeed.spec.ts` | revision re-read | DS-006 | Still Valid | IMP-02 | Reuse; whole `test:nuxt` |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| AE-R01 | all (unit/integration) | server unit, integration, boundary tests | Reused | IMP-03, IMP-05, IMP-06, IMP-07, IMP-10, IMP-11, IMP-12, IMP-13 | IMP-12 (3,736 server unit tests) ran on the SR-011 move; IMP-13 (222 tests in 42 files plus the journal-store test) ran on `db89ac26d3`; their failures are environment-only (no pnpm, root, VPN, `tracked-imports` 5 s timeout), as recorded in the handoff |
| AE-R02 | UC-001, AC-001…004 | Lead Radar unit + typecheck + render | Reused | IMP-08, IMP-08b, IMP-09 | Lead Radar unchanged since `932b5ca` |
| AE-R03 | DS-006 | web guards/specs | Reused | IMP-02 | `git diff --name-only 29015e6148 e7ebf6a440 -- autobyteus-web` is empty |
| AE-01 | gate | web typecheck on the code HEAD | Existing Test | `node ./scripts/typecheck.mjs` in `autobyteus-web` | server files the web typecheck compiles changed after IMP-02 |
| AE-02 | gate | server typecheck with this round's new test files | Existing Test | `node ./scripts/typecheck.mjs` in `autobyteus-server-ts` | new durable test files must hold the test-file baseline |
| AE-03 | AC-017, UC-022, UC-002 | application-backend integration (standalone server, Brief Studio package, worker `delete`) | Existing Test | `pnpm -C autobyteus-server-ts test:integration:prepare`, then `vitest run tests/integration/application-backend` | IMP-06b ran on `d8cabc0fef`; `e7ebf6a440` changed the publication's projection service construction |
| WS-01 | all preserved behavior (UC-006…UC-024) | whole server E2E | Existing Test | `env -i … pnpm test:e2e` | TESTING.md: API/E2E runs it once per ticket for a server change |
| WS-01b…e | same | reruns: files that hit the mid-run `dist` rebuild (b); host-only failures with their controls (c: `setpriv`, d: `sqlite3` shim, `/.dockerenv` hidden); `tests/e2e/applications` on `db89ac26d3` (e) | Existing Test | see the report | the worktree moved from `e7ebf6a440` to `db89ac26d3` and `dist` was rebuilt while WS-01 ran (Rule 9) |
| WS-02 | DS-006 | whole web `test:nuxt` | Existing Test | `pnpm -C autobyteus-web test:nuxt --maxWorkers=2` | web source changed; implementation ran a subset |
| WS-03 | UC-004 | conversation order invariant | Existing Test | `env -i … pnpm test:conversation-order` | streaming/run-history server code changed |
| FS-01 | build | fresh clone, desktop `build-linux-arm64` job | Existing Test | `gen-arm64-job.py` from `.github/workflows/release-desktop.yml` | contract/SDK package changed |
| FS-02 | AC-011 | fresh clone, application SDK `verify` job steps | Existing Test | the `verify` job's steps from `.github/workflows/release-application-sdk.yml` | SDK contracts package changed; handoff item 7 |
| API-80-01 | AC-001, AC-005, QR-002, REQ-001 | Lead Radar Delete of a done search on a built node | Durable | Lead Radar `tests/e2e/search-deletion.e2e.test.ts` | the run's folder, history row, memory-search entry, lookups, binding, the binding's journal events (IR-004), Agent activity, feed revision and the app's rows are only real on a node |
| API-80-02 | AC-001 | failed search | Durable | same file | each status |
| API-80-03 | AC-001 | stopped search | Durable | same file | each status |
| API-80-05 | AC-002, RU-02, AC-005 | running search, open run view, late events | Durable | same file | stop-then-delete timing on real runs |
| API-80-06 | AC-004, RU-01, RU-04 | node fails the run removal; retry | Durable | same file, run under `setpriv` without `CAP_DAC_OVERRIDE` (root ignores folder modes) | the real refusal path |
| API-80-07 | AC-007, AC-009 (node side), UC-004, UC-020 | run view stream, commands, `/ws/run-status` of a working Lead Radar run | Durable | same file | SD-01 on the real app (the user's reported defect) |
| API-80-08 | AC-012 (Lead Radar), QR-003 / AC-011 (package built with devkit 0.1.2) | whole Lead Radar real-node suite | Existing Test | `RUN_LEAD_RADAR_E2E=1 … vitest run tests/e2e/lead-radar.e2e.test.ts` | Lead Radar TESTING.md: required for a `src/backend/` change; every Lead Radar journey on the merged machinery. A failure there is compared with a base build (`1b9c6c9737` in a separate worktree) |
| ARD-01 | UC-002 team, REQ-001, AC-005 | app team run delete: members' folders and memory, history, lookups, binding/member/journal rows, activity, revision | Durable | `autobyteus-server-ts/tests/e2e/applications/application-run-deletion.e2e.test.ts` | handoff item 3: `deleteApplicationTeamRun` on a real node |
| ARD-02 | AC-006, QR-001 | second app deletes app A's binding ID and a user run ID | Durable | same file | handoff item 2 |
| ARD-03 | UC-021, AC-008 (node side), AC-005 | team view socket of an app team: statuses, commands refused, after delete not running | Durable | same file | team view on a real node |
| ARD-04 | AC-014, UC-010 | node restart with an ATTACHED app binding: still ATTACHED, restored with the Application profile (its app tool works), no restart reminder | Durable | same file | handoff item 5 |
| AOC | AC-014 (recorder), AC-015, REQ-011 | outside-collaboration on built nodes, incl. a peer node | Durable | `tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` (from the ticket probe) | written for this ticket, never run on the merged code |
| UI-80-01 | UC-001 (UI), AC-001 Cancel | Lead Radar page in the studio: Delete, confirm dismiss/accept, running search text, next selection | Durable | Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` new case | real `confirm()` and re-read |
| UI-80-02 | AC-007, AC-009, UC-004, UC-020, RU-03 | studio run view of a working Lead Radar run (live, read-only: notice, no "+", Stop while working, settings read-only; ended), Runs list dot, Agent activity re-read after delete | Durable | same UI file | the user's reported screen; AC-009's "+", Stop and settings checks added during the round |
| UI-80-03 | AC-008, UC-021, ASM-001 | studio team view of a working Brief Studio team with real team and member statuses, live, after reload; base-server control | Temporary Probe | `probes/tmp-ui-80-03-brief-studio-team-view.e2e.test.ts`, run from Lead Radar's e2e folder (its harness, scripted model, studio web) with Brief Studio's slot set to the native runtime and the scripted model (member profiles as the node reports them) | Brief Studio is not Lead Radar's to test durably and the platform repository has no browser-against-built-node harness; ARD-03 is the durable node-side check of the team view |
| AE-04 | AC-017 | `pnpm -C applications/brief-studio start` standalone host smoke | Journey | start, page and backend answer, stop | package-level start check named by AC-017 |
| LIVE-01 | AC-012 (Codex), AC-001 (Codex-backed run) | Lead Radar at its default runtime (Codex, real model) on a built node: a search, then Delete | Temporary Probe | `probes/tmp-live-codex-delete.ts` (from Lead Radar's `tests/e2e/live/live-full-run.ts`, `codex-default`, Tavily stand-in) | added during the round: the scripted suites run the native runtime only; the user's default runtime is Codex |
| LIVE-01b | AC-012 (Codex: app tools, no integration variables) | what the node sends the real `codex app-server` for an app agent's thread | Temporary Probe | the LIVE-01 probe with `CODEX_APP_SERVER_COMMAND` = `probes/codex-tee.sh` (records the JSON-RPC; only its structure is kept) | added after LIVE-01 met the Codex quota: the thread's configuration shows the tools and variables without a model turn |

- Test progress log needed: Yes (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-80-01…03, 05…07 | Lead Radar `tests/e2e/search-deletion.e2e.test.ts` | Lead Radar's delete contract with the node is only provable against a real node; future platform changes must keep it |
| UI-80-01, UI-80-02 | Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (two cases) | the user's screens |
| ARD-01…04 | `autobyteus-server-ts/tests/e2e/applications/application-run-deletion.e2e.test.ts` | the platform capability for every app, independent of Lead Radar |
| AOC | `autobyteus-server-ts/tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` | REQ-011 at the built-node boundary |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| ARD-* | `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | add a `deleteProbeBinding` query that calls `context.agentExecution.delete` | the fixture's other queries unchanged |
| UI-80-01/02 | Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` `enterApplication` helper | the studio's button reads "Enter" and an entered app shows `application-full-mode` (since autobyteus-732) | the older cases' other stale selectors are FU-012 |

## Durable Coverage To Remove

None. (API-80-04, planned as a new case, was dropped before it was kept: on a real node neither a removed workspace folder nor a file in its place makes the launch fail, because the run is created before anything after Lead Radar's own checks can fail. AC-003 is proven by Lead Radar's `tests/search-deletion-service.test.ts` (IMP-08), and the no-binding branch of the delete runs in API-80-01's second delete.)

## Live Environment And Fixture Plan

- Startup order and commands: build server → Lead Radar `npm run build` → Lead Radar suites (each starts its node, scripted model, Tavily stand-in; the UI suite also `nuxt dev` and Chromium) → platform built-node files under `env -i`.
- Environment choices that materially affect the run: `LEAD_RADAR_RELEASE_FILE=/nonexistent` (import the fresh `dist/importable-package`, built with devkit 0.1.2); `AUTOBYTEUS_SHOW_APPLICATION_RUNS=true` for Runs list checks.
- Health / readiness checks: harness markers.
- Seed data / fixtures: scripted runs only.
- Evidence: per-case logs, JSON receipts, screenshots; credentials never written.
- Owned processes and temporary state to clean up: each suite stops its own; check no leftover `lead-radar-e2e-*` folders or processes.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real model's turn on Codex calling the app's tools; Claude runtime live | LIVE-01/01b ran on Codex up to the provider, which refused the turn: the account's Codex quota is spent until 2026-12-10 08:49. No Claude login is assigned to the validation (the test vault holds only an Anthropic API key). The thread's tools and variables are proven (LIVE-01b); that the Agent Tools MCP session a Codex thread is given answers tool calls is WS-01's AAR-04 (fake Codex CLI, a user's run); each runtime's profile is IMP-05's factory tests | Low | No | rerun `probes/tmp-live-codex-delete.ts` after the quota resets if delivery wants a model turn |
| Integration variables present in a user run started next to an app run (the positive half of AC-012) | needs an integration configured on a test node; the app half is LIVE-01b (no `shell_environment_policy`); factory unit tests cover both halves | Low | No | none |
| Desktop packaging steps that need docker or another OS | host-limited (known) | Low | No | none |
| SDK publish, npm provenance | release step (delivery, DEC-004) | — | No | delivery |

## Ambiguities Or Reroute Triggers

None at planning time. Found while running (follow-ups, not reroutes; see the report): FU-010 (urgent, Lead Radar API-17 hangs on head and base alike), FU-011 (the run removal's partial-failure message and order), FU-012 (urgent, Lead Radar's older UI cases stale since autobyteus-732), FU-013 (urgent, two web specs outside the ticket).

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added and fixture updated)
- Reroute Required Before Validation Execution: `No`
- Notes: case order follows the behavior: Lead Radar delete cases first, then the run view, then the platform cases, then whole suites and fresh-start builds in the background, one heavy run at a time.
