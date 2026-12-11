# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (`Approved`, solution revision `SR-008` basis; REQ-001..REQ-011, UC-001..UC-015, AC-001..AC-017, QR-001..QR-003, DEC-001..DEC-020)
- Investigation Notes: `tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Solution Revision Record: `tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md` (SR-001..SR-012)
- Design Spec (required on every route): `tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (read with its SR-005..SR-012 revision sections; SR-012 is authoritative for the dependency rules)
- Supplemental Task Artifacts: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (TR-007, TR-008, VIS-014, UXJ-003, UXJ-005); `product-design-request.md`; probes `probes/prb-001-usage-limit-what-clients-see.mjs`, `probes/prb-002-team-member-usage-limit.mjs`; `follow-ups.md` (FU-001..FU-006)
- Design Review Report: `tickets/in-progress/turn-failure-error-and-continue/design-review-report.md` (ARCH-REV-001..ARCH-REV-009, Pass on SR-012)
- Architecture Review Revision Record: `tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Implementation Handoff: `tickets/in-progress/turn-failure-error-and-continue/implementation-handoff.md` (IR-003; Checks Run IMP-33..IMP-45 and the carried rows)
- Implementation Revision Record: `tickets/in-progress/turn-failure-error-and-continue/implementation-revision-record.md`
- Code Review Report: `tickets/in-progress/turn-failure-error-and-continue/code-review-report.md` (CRR-002, Pass 10/10; `Large` / `High`)
- Code Review Revision Record: `tickets/in-progress/turn-failure-error-and-continue/code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `tickets/in-progress/turn-failure-error-and-continue/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (round 2, `Fail`, 86%; `API-REV-001` was round 1, `Fail`, 74%)
- Current Investigation Round: `2`
- Round 2 trigger: the Code Reviewer's `Pass` (CRR-006, 10/10) on implementation rounds IR-004 and IR-005 (the round-1 stopped-Org defects CR-006, CR-007, CR-008 fixed; `postNotice` removed); HEAD `5ada810fc6` (documents on top of `be6cb45ccf`); product source last changed in `5515538c62` (server only: web, autobyteus-ts and the contract packages are unchanged since `ab42c4f080`); the Code Reviewer asked for a rerun of the API-REV-001 cases and the rest of the plan.
- Round 1 trigger: the Code Reviewer's `Pass` (CRR-002, round 2, Targeted Delta Review) on IR-003; HEAD `b370c5009d` (review documents on top of implementation `2ce75157db`); product source last changed in `e95b0a074d` (server) and `ab42c4f080` (web); base `origin/personal` `5fb7eccc55` merged
- Prior Investigation Reviewed: this file as written in round 1 (`API-REV-001`); its decisions stay unless a row below says otherwise
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A turn that ends in an error with no answer is one stored failure (a `turn_failure` raw trace in the run's own raw traces, SR-009..SR-011): one card at the failed turn on every client, after a reload and after a server restart (REQ-001..REQ-003); the run's status reads Error until a newer turn starts, live or not live, in every run list, header and Team member row (REQ-004); the card of the latest failed turn offers Continue (one new turn with the one-sentence notice, no replay, no tool run by the platform, once per failure across clicks, clients and Model Routing) and "Switch model" (the picker lists only usable models; "Switch and continue" switches in place and continues in one action; a refusal changes nothing and keeps the form open) (REQ-005..REQ-010); one rule shows the platform text an input carried under "Show the full message" (REQ-011). The Code Reviewer's `Pass` leaves the real-stack proof of five things to this round (their message and `code-review-report.md` Residual Risks): Continue and Switch-and-continue of a Team member and an Org unit after a stop and after a server restart, including a member that has not started since (PRB-002, AC-012 (b), AC-013, AC-016 (b)); the two-client Continue and Switch races (AC-008, AC-015); the refused-switch form on a built server; ARCH-REV-009's named residual (a turn stopped before it wrote any record); and what the implementation did not run (real Codex and Claude, a native run through a built server, UL-16, `test:electron` / the phone probe, a real phone, a large-Team tail-read measurement).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001..UC-015 (the requirements doc's table; design spec's "Use Cases And Production Paths" has the same IDs).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger and the `UC-*` it belongs to:
  - RS-1 (UC-004, UC-005, UC-007; PRB-002): the user opens a Team whose member failed on the limit **after the Team was stopped, and after a server restart**, and clicks Continue on that member's card. Trigger: `CONTINUE_TURN` on the Team stream (as the web client sends it).
  - RS-2 (UC-004, UC-013, UC-015): "Switch and continue" on that stopped member's card, then the member's next typed message shows the hand-over under "Show the full message" (AC-016 b).
  - RS-3 (UC-004, UC-013): the same for an Org unit (a direct agent unit and a Team unit's member).
  - RS-4 (UC-011, UC-013; QR-002): desktop and phone are two clients of one node on one failed run: both click at once (Continue/Continue, Switch-and-continue/Continue in both orders).
  - RS-5 (UC-013, TR-008, VIS-014): the node refuses a switch (the picked model stopped being usable between opening the picker and clicking); the user sees the refusal line, the form stays open, and picks again.
  - RS-6 (UC-003, UC-006, REQ-006): a native run whose call fails after it already ran a tool, then Continue.
  - RS-7 (UC-010, UC-007): after a failure the user types a message; the run leaves Error; the old card keeps its text and loses its buttons.
  - RS-8 (UC-014): every other runtime blocked or signed out; the picker's empty text; Continue stays.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None` so far.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): automatic continue on a Settings save; retry inside the runtime; an application-owned run's failure; Continue/Switch on a peer node's run (DEC-014, FU-002); an input that failed before it was sent (DEC-011); a switch from a card of an older failure.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002 | Changed | requirements doc; IMP-43 (TF-D-01..04) | one card live, after reload, after restart: reused desktop probe (IMP-43) + phone bundle on a real node (new MSP-83 case) |
| UC-003 | Changed | AC-011 | native provider failure through a built server (API-17); Codex/AGY failure shapes in API-10 / API-12 |
| UC-004, UC-005 | New | AC-004, AC-005 | Continue on live, stopped Team member / Org unit (API-10, API-11, API-13), standalone (reused IMP-43 TF-D-03) |
| UC-006 | New | AC-006, AC-007, AC-017 | native with a tool call before the failure (API-17); scripted Codex/AGY request capture (API-10, API-12); real Claude/Codex (API-44, Not Tested if not run) |
| UC-007 | Changed | AC-002, AC-003 | Error on every carrier: Team member rows, member header (API-10, API-11), phone list/header (MSP-83), after restart |
| UC-008, UC-009 | Changed (card) | AC-010 | UL built-server suite (IMP-38, reused) and UL-16 live router (API-46) |
| UC-010 | Passing through (Continue removal new) | AC-009 | API-16 |
| UC-011, UC-012 | New | AC-008, AC-015, QR-002 | API-14, API-15, two-client MSP-83 case |
| UC-013 | New | AC-012, AC-013, AC-015 | API-12, API-13, MSP-83 cases |
| UC-014 | New | AC-014 | API-18 (server side) + MSP-83 (the picker's empty text) |
| UC-015 | Changed | AC-016 | API-12 (Team member), API-13; standalone and Model Routing rows reused (IMP-43 TF-D-06; IMP-38) |
| Boundary: `AgentRun` offline frame vs the not-live carriers | Changed (SR-012) | ARCH-REV-009 residual; CRR-002 C-14 | API-19 |
| Boundary: contract packages, GraphQL generated types, web build | Changed | build inputs | fresh-start build proof (API-42) |
| Boundary: QR-001 redaction | Preserved | QR-001 | API-20 (key-bearing error text stored and shown redacted) |
| Boundary: QR-003 runs stored before the change | Preserved | QR-003 | API-10 (an ordinary run's history: no card, no Error) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | failure derivation, raw-trace record and reader, claims, continuation, roots | IMP-35 unit (1217 files), IMP-36 integration, 15 mutations (IMP-44) | Team/Org after stop and restart through real roots; races across two sockets | Built-server E2E (API-10..API-20) |
| API / transport / contract | Yes | `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on agent, Team and Org streams; `TURN_FAILED`; `last_turn_failed` on every status carrier; `fallbackLaunchSuggestion` | contract tests (IMP-09), handler unit tests | Frames as a real client receives them on Team and Org streams | Built-server E2E over WebSocket and GraphQL |
| Frontend component / state | Yes | `TurnFailureSegment`, `TurnFailureSwitchPicker`, `FullMessageToggle`, `runStatusDisplay` | 56 specs / 543 tests (IMP-41), web full suite (IMP-11) | The card and form against a real node's frames | Browser journey on the phone bundle and desktop window |
| Browser integration / user journey | Yes | the card, Switch form, picker, status on desktop and `/mobile` | IMP-43 desktop probe (standalone, scripted); IMP-42 demo phone probe (demo data, not a node) | Team member, refused switch, empty picker, two clients on a real node; phone bundle against a real node | New MSP-83 case module in the phone probe (real nodes, production phone bundle) |
| Authentication / session / permissions | No (node credential unchanged) | — | — | Every probe uses the node credential as the app does | — |
| Desktop renderer / web-equivalent UI | Yes | same web code | IMP-43 | two-client desktop + phone | MSP-83 two-client case |
| Desktop shell / Electron-specific integration | No (DEC-007: no native shell change; `autobyteus-web/electron/` unchanged) | — | — | — | `test:electron` not required by TESTING.md (no `electron/` change) |
| Process / lifecycle | Yes | stop, restart, restore of Team/Org members with a failed turn | UL suite restarts; IMP-43 restart (standalone) | Team member after stop/restart (CR-001) | API-11, API-13 |
| Persisted-data transition | Yes (additive `turn_failure` record; optional `preface`) — `Directly Usable — No Migration` | raw traces | readers' unit tests | an ordinary older run opens as before | API-10 (ordinary run), API-17 (restart read) |
| Worker / queue / distributed coordination | Yes | per-run recorder queue ordering; concurrency of claim | recorder unit tests, M4/M9/M10 mutations | race on a built server | API-14, API-15 |
| External integration | Yes | Codex, Claude, AGY, native runtimes | scripted fakes only | real Codex / Claude CLIs and a real provider request | API-44 (live, gated), UL-16 (API-46) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue` (local only), ticket folder `tickets/in-progress/turn-failure-error-and-continue/`
- Project type and runtime stack: pnpm monorepo, Node 22.23.5 (Linux 6.12 container, uid 0, aarch64), TypeScript server (`autobyteus-server-ts`, built `dist/app.js`), Nuxt web (`autobyteus-web`, desktop window and the production phone bundle `/mobile`), `autobyteus-ts` core, contract packages
- Project testing guideline path(s): `TESTING.md` (repository root, read in full for the layers, "Choosing the path", "Cheap gates and whole suites", "Fresh-start build", "Environments, credentials and data", "Test vault", "Machine load", Rules); `AGENTS.md`; `DESIGN.md` (rule 11 no dead code); `autobyteus-server-ts` and `autobyteus-web` package READMEs for the test commands
- Conflicting, missing, or unclear project instructions: none found. `pnpm` is not on `PATH` (corepack only): a shim `/tmp/api83-bin/pnpm` runs `corepack pnpm`. `NODE_ENV=production` is set in this shell: every command runs under `env -u NODE_ENV` or `env -i`.
- Changed build-input paths (the guideline's list compared with `git diff --name-only 5fb7eccc55...HEAD`): contract packages `autobyteus-agent-presentation-contracts/**`, `autobyteus-collaboration-stream-contracts/**`, `autobyteus-team-stream-contracts/**` (tracked `src/` and `dist/`) and `autobyteus-web/generated/graphql.ts` match the guideline's build-input list → **fresh-start build case API-42**. No `package.json`, lockfile, `tsconfig`, `scripts/**` or workflow change on the branch (checked with the guideline's patterns).
- Required environment variables or secrets available: no secret is needed for the scripted cases. Live cases (API-44, API-46) use the test vault only, through `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` (the vault exists on this host; key presence is checked with `pnpm test-vault status` before any live case; no key is read from a file or the environment, none is printed).
- Base moved: `origin/personal` is now `a5fd91882b` (autobyteus-779, test-vault edit, 5 server/web files overlapping the build-input list only through `TESTING.md` and web `build/` files); this round validates the branch as handed over (base `5fb7eccc55` merged). The base merge belongs to delivery ([reusing-test-results.md](#)).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Cheap gates and whole suites" | what API/E2E owns | whole server E2E (`pnpm test:e2e` under `env -i`), whole phone probe (`test:e2e:mobile-shell`, renderer code the phone bundle includes changed), `test:conversation-order` (implementation ran it) |
| `TESTING.md` "Fresh-start build" | build-input match | fresh `git clone --no-local`, `pnpm install --frozen-lockfile`, the release job's commands in order; macOS-only steps are `Not Tested` |
| `TESTING.md` "Machine load" | one heavy run at a time, `--maxWorkers=2` for web suites | `uptime` before each heavy run; never wait in a loop for load |
| `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` header | the built-server harness this plan extends | gate `RUN_USAGE_LIMIT_SWITCH_E2E=1`, scripted Codex (`tests/fixtures/codex-usage-limit-app-server.mjs`), scripted AGY (`agy-failure-cli.mjs`), scripted LM Studio model |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` header and `mobile-*-cases.mjs` | the phone-bundle probe; each case module owns its node | cases are selected with `--cases=<IDs>`; new case IDs take `MSP-83-<n>` (TESTING.md) |
| `autobyteus-web/tests/e2e/turn-failure-desktop-probe.mjs` header | the implementation's desktop real-stack probe (standalone, scripted Codex and AGY) | reused as IMP-43 |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| built server of this worktree | `autobyteus-server-ts` | `env -u NODE_ENV pnpm -C autobyteus-server-ts build` (done at HEAD: `/tmp/api83/build.log`, 0 TS errors, bootstrap smoke passed); each case starts `dist/app.js` on its own temp data root and port | scripted Codex/AGY/LM Studio: no credentials | log line `Server listening at`, GraphQL `{__typename}` | SIGTERM, then SIGKILL after 20 s; remove the temp root |
| phone production bundle | `autobyteus-web` | `pnpm build:mobile-web` (the probe's own prerequisite), served by the node at `/mobile` | one build per worktree | `/mobile` answers | the probe removes its temp root |
| desktop window | `autobyteus-web` | `nuxt dev` against the case's node (as the probe does) | one dev server at a time | frontend URL answers | the probe stops it |
| scripted LM Studio model | test process | in-process HTTP server of the test | records every request | model list answers | closed in `afterAll` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| agents, Team and Org definitions and runs | public GraphQL (`createAgentDefinition`, `createAgentTeamDefinition`, `createAgentOrgDefinition`, `createAgentRun`, `createAgentTeamRun`, `createAgentOrgRun`) | test-owned data root and HOME; the user's node on port 8000 and its data are not touched | temp root removed at the end; evidence extracted into the ticket |
| a usage-limit failure | scripted Codex app server state file `{"mode":"limit"|"ok"}` (UL fixture) | no real quota | — |
| a provider failure on the native runtime | scripted LM Studio model answering HTTP 500 with a body for a tagged request | no real provider | — |
| node credential | `builtServerLaunchEnvironment()` / `probeNodeEnvironment()` (existing helpers) | per-process credential | — |
| live provider key (API-44, API-46 only) | test vault (`AUTOBYTEUS_TEST_VAULT`) | read by the server/test through the vault only | never printed, never in evidence |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec and implementation-handoff references: design-spec "Persisted Data / State Transition Decision" and its SR-009 revision; implementation handoff "Persisted Data Transition Check" (no migration code, no startup gate; readers treat a run with no `turn_failure` record and no `preface` as "none")
- Representative existing-data setup and required behavior: an ordinary run (answered turns, no failure) opens through the normal readers with no card and no Error (API-10 includes one); a run's traces that already end at a failure are read back after a restart (API-11, API-17). A run stored by the base build (before this change) is the same shape as an ordinary run with no record; its open as before is covered by the readers' unit tests (`turn-failure-records.test.ts` "a run with no failure", `turn-failure-replay.test.ts`).
- Evidence planned for the approved direct-use outcome: API-10 (ordinary run), API-11 / API-17 (restart read)
- Migration-specific completion/recovery scenarios: `N/A` (no migration)
- Upstream ambiguity or reroute required: none

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/agent-execution/turn-failures/*` (records, claims, notice), `tests/unit/agent-collaboration/execution/services/failed-turn-continuation.test.ts`, stream-handler tests (`agent-team-stream-handler`, `agent-org-stream-handler`, `continue-turn-command`) | the reader, claim, continuation and handlers, including a not-started member through the real claim | REQ-005..REQ-007, REQ-009; CR-001 | Still Valid | IMP-35 `Test Files 5 failed | 1217 passed` (the five failures are the root user's, private network, ETag flakiness: not this change) | Reused as IMP-35 / IMP-35b |
| `autobyteus-server-ts/tests/integration/**` (history, status frames, projection) | read paths | REQ-002, REQ-004 | Still Valid | IMP-36 `102 passed | 21 skipped` | Reused |
| `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (UL-01..UL-16) | Model Routing's usage-limit switch with the claim and the shared continue sentence, restarts | REQ-008, REQ-007; UC-008, UC-009; AC-010 | Still Valid (the branch changed 15 lines: the shared continue sentence) | IMP-38 `15 passed | 1 skipped` (UL-16 gated) | Reused; UL-16 run in API-46 |
| `autobyteus-web/tests/e2e/turn-failure-desktop-probe.mjs` (TF-D-01..06) | standalone failed run on a real built server: card, Error, reload, restart, Continue, Switch and continue, full message | AC-001..AC-007, AC-012, AC-013 (standalone), AC-016 (a) | Still Valid | IMP-43 `Pass` | Reused |
| `autobyteus-web/tests/e2e/turn-failure-demo-probe.mjs` | the card and the switch on the demo build at phone size (demo data, not a node) | UXJ-003/005, TR-008 | Still Valid (demo-only: it proves rendering against scripted demo data, not a node) | IMP-42 | Reused; its limits are why a real-node phone case is added |
| `test-support/conversation-order/*` | one failed-turn history through every way a conversation opens | REQ-002; autobyteus-681 lesson | Still Valid | IMP-39 `85 passed` | Reused |
| web specs (`TurnFailureSegment.spec.ts`, `TurnFailureSwitchPicker.spec.ts`, `runStatusDisplay`, handlers, `demoStreams`) | component and store behavior | REQ-004, REQ-005, REQ-009, REQ-011 | Still Valid | IMP-41 `56 passed | 543 passed`; IMP-11 full suite | Reused |
| `autobyteus-ts` unit (`turn-failure-trace`, `jsonl-log-file`, `run-memory-file-store-runtime-switch`) and live `failed-call-keeps-input-live.test.ts` | trace type, backward scan, native kept input | REQ-006 | Still Valid | IMP-22 (2 root-user failures), IMP-31 | Reused |
| 15 mutation checks (IMP-44) | the rules the unit tests must pin | REQ-004, REQ-007, REQ-009, REQ-011, CR-001, CR-005 | Still Valid | IMP-44 `15 of 15 CAUGHT` | Reused (judged, not repeated) |
| tests that assert the old behavior (three live `ERROR` rows, separate failure store, "Stopped" for a failed run) | stale against SR-008..SR-011 | — | Checked by search: `git grep -n "turn_failures.jsonl\|TurnFailureRecorder\|TurnFailureStore"` over tests and docs, and the three-row assertion in `conversationCompletion` specs | recorded in the report (API-47) | Searched (API-47): no hit; no edit needed |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` LT90-E2E-003 (ungated) | a size refusal ends the turn: the test waited for `AGENT_STATUS idle` after the refusal | REQ-004, AC-002 (a failed turn leaves Error, not idle) | `Needs Update` (made untrue by this ticket: the refused turn now leaves status `error` with `last_turn_failed`) | whole server E2E (API-40) failed on it; the clean base passes the old assertion | Rewritten in round 2 (one assertion); `API-40-lt90-e2e-003-rewrite.log` |
| `autobyteus-server-ts/tests/e2e/runtime/native-model-handover-built-server.e2e.test.ts` MH-01 (gated `RUN_AGY_FAILURE_E2E=1`) | the hand-over text is not a stored row (a JSON-string search) | REQ-011 (the hand-over rides the first row as its `preface`), AC-016 (b) | `Needs Update` (made untrue: the row now carries it as `preface`) | failed on HEAD, passes on the clean base (`API-45-agy-family-run1.log`, `API-45-agy-family-base.log`) | Rewritten: no entry's `content` holds the notice; exactly the typed row has a `preface` and it holds the notice |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-switch-native-built-server.e2e.test.ts` RS-10 (gated) | the stored trace list after a switch ("only the work packet is saved") | REQ-002 (a `turn_failure` raw-trace record per failed turn) | `Needs Update` (made untrue: the traces now include a `turn_failure` record) | failed on HEAD, passes on the base | Rewritten: the lists include `turn_failure`; comments say why |
| `autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs` (the scripted Codex) | turn ids `<thread>-turn-<n>` with `n` per process | the fixture stands in for Codex, whose turn ids are unique | `Needs Update` (a node restart resumes the thread in a new process and the ids repeat: the failed turn and the continue turn became one turn on the phone; found by `MSP-83-3` in the whole probe) | `MSP-83-3` before (`msp83-run8`: the failed turn's user row and card vanished after Continue) and after the fix | Fixed in round 2: `<thread>-turn-<pid>-<n>`; the UL suites, the TFC file and both browser probes were rerun on it |
| the gated scripted family (`RUN_AGY_FAILURE_E2E=1`, 22 files that touch runtime switch, history, restore, delegation, Teams) | continue/switch/restore stories around the changed code | REQ-002, REQ-004, REQ-009, REQ-011 | `Still Valid` except the three rewritten above; eight tests are red on the clean base too (FU-016) | `API-45-*` | run once on HEAD and (for the failures) on a clean base build; judged by cause |
| `autobyteus-server-ts/tests/e2e/runtime/agy-failure-transport.e2e.test.ts` (gated `RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND`) | a failed AGY turn's `ERROR` text through the agent, Team and Org public streams, then a normal next turn | QR-001, REQ-001 (the failure's text on every client) | Needs Update (stale before this ticket, not made so by it): the Agent scope, D01, D02 and the restore case pass (10 of 10), but its 14 Team and Org scope cases wait for a member's `ERROR` on the root stream, which autobyteus-688 C-6 (`809acffadb`) removed from Team and Org root streams; the 688 whole-suite runs skipped the file (gate off), so it was never rerun | `evidence/API-21-agy-failure-transport.log` | Recorded as follow-up FU-007 (urgent: it is red and hides the next regression); not rewritten in this ticket |

## Planned Cases

Narrowest first. IDs are reused across rounds.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps (for `Reused`: the implementation check ID) | Why (Temporary Probe: why not durable; `Reused`: why it still holds) |
| --- | --- | --- | --- | --- | --- |
| API-01 | build | built server at HEAD | Existing Test | `env -u NODE_ENV pnpm -C autobyteus-server-ts build` | `dist/` must be current for every built-server case; mtimes of eight `src` files were newer than `dist/app.js`, so it was rebuilt (done) |
| API-02 | typechecks, unit, integration, web specs, guards, conversation-order, UL built-server e2e, desktop probe, demo probe, mutation checks, contract tests | server / web / contracts | Reused | IMP-33 module graph, IMP-34 server typecheck, IMP-35 / IMP-35b server unit, IMP-36 integration, IMP-38 UL e2e, IMP-39 conversation-order, IMP-40 web typecheck, IMP-41 web specs, IMP-42 demo probe, IMP-43 desktop probe, IMP-44 mutations, IMP-45 guards, IMP-22 / IMP-31 autobyteus-ts, IMP-09 contracts, IMP-11 web suite | Each ran on `ab42c4f080`; `git diff --name-only ab42c4f080 HEAD` lists only `tickets/` files, so no product file changed after them (`IMP-22`, `IMP-31`, `IMP-09`, `IMP-11` stand per the handoff's own check of `git diff <their commit> HEAD`). Their evidence has the header and the line to look for. |
| API-10 | UC-001, UC-002, UC-004, UC-005, UC-007, UC-010; AC-002, AC-003, AC-005, REQ-004, QR-003 (PRB-002 setup) | built server, Team stream and member stream, scripted Codex | Durable (`TFC-01`) | a Team with two Codex members on a built server; the operator member's turn fails on the usage limit while the team stream is open; assert one `TURN_FAILED`, no extra `ERROR` row, Error on the member through team status and the member's own stream; a late team snapshot and `getTeamMemberRunProjection` show one card; the lead (never messaged) shows no failure; `CONTINUE_TURN` on the live Team after the limit resets: `accepted`, one new Codex turn whose text is the continue sentence only; the request text is not sent again; second `CONTINUE_TURN` `already_continued` | the PRB-002 setup on a real stack, which the implementation covered only at handler level |
| API-11 | UC-004, UC-005, UC-011; AC-012 (b), AC-013 basis, CR-001 | Team stopped, server restarted, scripted Codex | Durable (`TFC-02`) | after API-10's failure: stop the Team (`terminateAgentTeamRun`); `CONTINUE_TURN` on the member's id through `/ws/agent-team/<id>` → restores and continues; then a second failure, graceful server restart, and **a member that has not started since the restart** (open the Team stream, send nothing, click Continue on the member's card) → `accepted`, once; the never-failed member answers `not_continuable` | CR-001 (the claim needs the memory folder the handler resolved, no recorder attached) |
| API-12 | UC-013, UC-015; AC-012 (b), AC-013, AC-016 (b), REQ-009, REQ-011 | Team member on Codex switched to scripted AGY | Durable (`TFC-03`) | stopped Team member's card: `CONTINUE_TURN` with `switch_to` the AGY model: `accepted`; the Team tree's launch for the member is AGY; the AGY request holds the hand-over then the continue sentence; frames/history: the "Agent runtime changed" row (no automatic-switch cause) then the "Continued after an error" row with `preface`; the member's next typed message after a second switch shows `preface` | AC-016 (b) for members had unit coverage only |
| API-13 | UC-004, UC-013; AC-013 for an Org; CR-001 | Org run with a direct agent unit and a Team unit, scripted Codex | Durable (`TFC-04`) | Org run; the direct unit and a Team-unit member fail on the limit; stop the Org; `CONTINUE_TURN` on the Org stream (`/ws/agent-org/<id>`, root correlation) for each → `accepted`; after a restart the same for a unit that has not started since; `Switch and continue` for one unit | the Org handler path (`agent-org-stream-handler.ts`) differs from the Team's |
| API-14 | UC-011, UC-012; AC-008; QR-002; REQ-007 | two agent-stream sockets on one failed standalone run | Durable (`TFC-05`) | two sockets (the real shape: desktop and phone are two clients of the node) send `CONTINUE_TURN` for the same turn in the same tick, repeated for several fresh failures: exactly one `accepted`, the other `already_continued`, one Codex continue turn; the continue turn fails again (mode stays limit): a new `TURN_FAILED` with a new turn id; the old turn `not_continuable`; the new turn continuable | AC-008 had only unit proof |
| API-15 | UC-011, UC-013; AC-015; QR-002 | two sockets: Continue vs Switch-and-continue | Durable (`TFC-06`) | on fresh failures, both orders (Continue first, Switch first) and simultaneous sends: exactly one `accepted`; the other is `already_continued` (or `already_switched` when the switch landed first and Continue then finds a newer turn: record what the code answers); no second Codex/AGY turn; the run's launch is consistent with the winner | AC-015 |
| API-16 | UC-010, UC-007; AC-009 | standalone run, typed message after a failure | Durable (`TFC-07`) | after the failure, a typed message through the stream runs; status leaves Error; `CONTINUE_TURN` on the old turn answers `not_continuable`; the old card's history keeps its text | AC-009, REQ-007 |
| API-17 | UC-003, UC-006; AC-006, AC-007, AC-011, AC-017 (native) | native AutoByteus run, scripted LM Studio model, built server | Durable (`TFC-08`) | the model calls a platform tool once (a tool the platform can run, with a visible result) then the next call fails (HTTP 500 body); one stored card after a reload and Error after a server restart; Continue: the next request's messages hold the failed turn's input once, the earlier tool call and result, then the continue sentence; the platform did not call the tool again; second Continue refused | native failure through a built server was not run by implementation |
| API-18 | UC-014; AC-014 (server side) | `availableAgentRuntimes`, `fallbackLaunchSuggestion` on a built server | Durable (`TFC-09`) | every other runtime unavailable (AGY scripted usage read blocked, LM Studio model list down, Codex blocked by the limit): the reading lists no model that can run, the suggestion is `null`; Continue still works | AC-014's data side |
| API-19 | UC-007; ARCH-REV-009's residual; CRR-002 C-14 | `AgentRun` ending frame vs not-live carriers | Durable if reachable (`TFC-10`), else `Temporary Probe` | failed run; a newer turn is started with a held turn and the run is stopped before its first record is written; compare `last_turn_failed` on the live ending status frame, the run history list and the run tree after the stop, and after a restart. Record what each says and whether the next read corrects it | the residual ARCH-REV-009 named |
| API-20 | REQ-001, QR-001 | key-bearing provider error text | Durable (`TFC-11`) | the scripted LM Studio error body contains a key-looking string; the stored `turn_failure` record, the live `TURN_FAILED` frame and the replayed frame hold the same redacted text, never the key | QR-001 |
| API-30 | UC-001, UC-007, UC-013; AC-002, AC-003, AC-012 (a, b), AC-013 on the phone | the production phone bundle against a real node | Durable (`MSP-83-1`) | new case module `mobile-turn-failure-cases.mjs` in the phone probe (own node with scripted Codex and AGY, own phone context 390×844): a standalone run and a Team member fail on the limit; the phone's run list, header and member row read Error; the card shows the usage-limit text, reset time (viewer's zone) and guidance; Continue; after a node restart the card and Error are back; Switch model → picker lists only usable models → pick → Switch and continue | TESTING.md: renderer behavior the phone offers is proven on the phone bundle too; IMP-42 ran the demo build only |
| API-31 | UC-013; TR-008, VIS-014 | phone bundle, a refused switch | Durable (`MSP-83-2`) | the picker lists a model that stops being usable before the click; "Switch and continue": the refusal line shows, the form stays open with the button enabled, nothing changed (launch, no marker row, Continue still offered); a second pick (a usable model) switches and continues | CR-005 on a built server |
| API-32 | UC-011, UC-013; AC-008, AC-015 | phone and desktop window are two clients of one node | Durable (`MSP-83-3`) | on one failed run, the phone clicks "Switch and continue" while the desktop clicks Continue (and the reverse): exactly one continue turn; the loser shows "Already continued." and no buttons afterwards | AC-015 through real clients |
| API-33 | UC-014; AC-014 | phone bundle, no usable model | Durable (`MSP-83-4`) | every other runtime blocked: Switch model shows "No other model can run now; continue after the reset." and Continue stays | AC-014 UI |
| API-40 | whole server E2E | built server | Existing Test | `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm test:e2e` (TESTING.md: server source changed) | the guideline's whole suite for server source; failures are judged by cause and, when they fail on the base too, filed as follow-ups |
| API-41 | whole phone probe | `pnpm -C autobyteus-web test:e2e:mobile-shell` | Existing Test | the whole phone probe, with the new cases | TESTING.md: renderer code the phone bundle includes changed |
| API-42 | fresh-start build | fresh clone of the commit | Journey | `git clone --no-local`, `pnpm install --frozen-lockfile`, the release job's commands in order (arm64 Linux job parsed from the workflow); macOS, signing and Docker steps `Not Tested` | contract packages and `autobyteus-web/generated/**` are build inputs |
| API-44 | AC-006, AC-017 on real runtimes | real Claude (and real Codex when it can fail without quota use) | Temporary Probe / gated durable | a real runtime's turn fails for a real reason that spends no quota (an invalid key; not signed in), the runtime is repaired, Continue: the real runtime takes the one-sentence notice and answers; only the test vault supplies the key | what a scripted fake cannot prove: the provider accepts the continue request on the same session |
| API-46 | UC-008; AC-010 (c) | UL-16 live router | Existing Test | `RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1 AUTOBYTEUS_TEST_VAULT=… vitest run … -t UL-16` | implementation skipped it |
| API-47 | stale-assertion search | repository text | Existing Test | `git grep` for the removed names and the old row behavior over tests, docs and scripts | tests this ticket's change made untrue are this ticket's work |
| API-48 | large-Team tail read | `test:e2e:run-history-read-budget` and a measured `last_turn_failed` read | Temporary Probe | measure one failed-turn backward read on a Team with many members/long traces (run the existing read-budget probe; add a timing probe for the failure read) | the implementation measured one read (~0.56 ms); a large Team was not measured |

- Test progress log needed (more than one case, or a case that runs long): `Yes` (`api-e2e-test-progress.md`)

### Case ID mapping (updated in round 1, after authoring the durable suite)

The durable built-server file names its tests `TFC-nn` (test-for-continue); the planned `API-nn` rows map to them as below. New cases found while authoring have their own rows. Every `API-nn` ID in the report stands for the same behavior as this table says.

| Planned ID | Test In `turn-failure-continue-built-server.e2e.test.ts` | Note |
| --- | --- | --- |
| API-10 | `TFC-01` | Team member, live |
| API-11 | `TFC-02` | Team stopped, server restarted, Continue |
| API-12 | `TFC-03` | the same, Switch and continue to AutoByteus (the picker's own suggestion; the model catalog must be read first after a restart) |
| API-13 | `TFC-04`, `TFC-04d`, `TFC-04e`, `TFC-04f` (stopped Org: with / without restart × a direct unit's Continue / a Team unit's member Switch and continue), `TFC-04c` (running Org, control), `TFC-04g` (control: a typed message starts a stopped Org's unit) | the reviewer's riskiest case |
| API-13b | `TFC-04b` | a stopped Org's member rows read Error (REQ-004): found while authoring API-13 |
| API-14 | `TFC-05` | two clients Continue/Continue; the continue fails again |
| API-15 | `TFC-06` | Continue vs Switch and continue, both orders |
| API-16 | `TFC-07` | typed message after the failure |
| API-17 | `TFC-09` | native AutoByteus (first call fails; a call after a tool call fails) |
| API-17b | `TFC-08` | refused switch on a built server (unknown model, unknown runtime; nothing changed; a valid pick then works): the reviewer's third request |
| API-18 | `TFC-12` | no model can run now |
| API-19 | `TFC-10` | ARCH-REV-009's residual |
| API-20 | `TFC-11` | QR-001 (native card text equals the wire's `ERROR` text; no raw provider payload kept) |
| API-13e (new, round 2) | `TFC-04h` (stopped Org, direct unit, Switch and continue), `TFC-04i` (stopped Org, Team unit's member, Continue), `TFC-04j` (stale click: Org stopped twice, second Continue `already_continued`, one continue turn), `TFC-04k` (running Org, direct unit, Switch and continue) | closes the Org handler's matrix (each unit kind, each command, stopped and running); `TFC-04h`/`04k` fail (FU-none: an in-scope `Fail`) |
| API-12b (new, round 2) | `TFC-13` | a Settings switch (`updateStoppedTeamRunSelections`) of a stopped Team's failed member, then a typed message: AC-016 (b) on a real stack |
| API-44 (round 2) | `TFC-14` (gate `RUN_TURN_FAILURE_CONTINUE_LIVE_CLAUDE=1` and the vault) | a real Claude Agent SDK run fails its first turn (not signed in), is restarted signed in, Continue |
| API-48 (round 2) | `TFC-15` (gate `RUN_TURN_FAILURE_CONTINUE_LARGE_TEAM=1`) | a stopped Team of 24 members with 8 MB traces each: the failure flag's read time |
| API-30..33 (round 2: six cases) | `MSP-83-1` standalone run (card, header, reload, restart, Continue); `MSP-83-2` Team lead (stop and restart, member row, Switch and continue, full message); `MSP-83-3` Org unit (stop, restart, Continue); `MSP-83-4` refused switch; `MSP-83-5` two phones, both orders; `MSP-83-6` empty picker | `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs`; the probe's duplicate-ID check finds the module through its import (`mobile-shell-case-ids.mjs` needs no edit) |
| API-45 (new, round 2) | the gated scripted family | see the inventory row |
| API-21 (new) | `agy-failure-transport.e2e.test.ts` (existing, gated) | run to see whether the ticket made it stale; its Team and Org scope cases fail for a reason older than this ticket (follow-up FU-007) |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-10 .. API-20 | `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` (gate `RUN_TURN_FAILURE_CONTINUE_E2E=1`) | the Team/Org real-root Continue, the two-client races, a native failure and the residual have no real-stack test; the UL suite's harness (scripted Codex, AGY, LM Studio) is the project's own pattern |
| API-30 .. API-33 | `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` (cases `MSP-83-1..6`, imported and called by `mobile-shell-probe.mjs`) | the phone bundle against a real node, the refused-switch form, two clients and the empty picker have no real-node coverage |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-30 | `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | import and call the new case module, header entry | the probe refuses a duplicate ID before it starts (`mobile-shell-case-ids.mjs` finds the module through the import) |
| API-12 / API-13 | `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | round 2 adds TFC-04h..04k, TFC-13, TFC-14, TFC-15 and a mutable node environment for TFC-14 | the round-1 tests are unchanged |
| API-40 / API-45 | the three rewritten tests and the Codex fixture (inventory rows above) | tests this ticket made untrue are this ticket's work | all pass after the rewrite |

## Durable Coverage To Remove

None. (The stale-assertion search, API-47, runs against what the implementation already rewrote; a stale file found would be rewritten, not skipped.)

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron wrapping the Nuxt web app; the Electron main process is unchanged (DEC-007: one web code base, no native shell change).
- Testing guideline, README, or development instructions used: `TESTING.md` "Choosing the path" (Renderer UI … Web unit tests + a browser probe; desktop-shell rows apply only when `electron/` changes) and the probe headers.
- Web-equivalent behavior: the card, Error status, picker, Continue on the desktop window — IMP-43 (desktop probe against a built server) and the phone-bundle cases above.
- Shell-specific or lifecycle behavior: none changed. `test:electron` is not required by the guideline (no `autobyteus-web/electron/` file changed, checked in API-02); not run.
- Chosen validation approach and why it fits the project: browser probes against probe-owned built nodes, headless Chromium (`/usr/bin/chromium`), the production phone bundle for `/mobile`.
- Server/frontend setup when browser validation is used: probe-owned node(s) from `dist/app.js`, `nuxt dev` for the desktop window, the phone bundle served by the node.
- How the run avoids disturbing an already-running desktop application: every node uses its own temp data root, HOME, loopback port and credential; the user's server on port 8000 and the Electron app are not touched.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: build (done) → `TFC` built-server E2E → phone case module → whole server E2E → whole phone probe → fresh-start build; one heavy run at a time.
- Environment choices that materially affect the run: `env -i` with a temp HOME; scripted runtimes (Codex fixture, AGY CLI fixture, LM Studio fixture); Model Routing off unless a case says otherwise.
- Health / readiness checks: server log line, GraphQL `{__typename}`, `/rest/health`, the probe's own readiness.
- Seed data / fixtures: the definitions and runs the cases create through public GraphQL.
- Test identities, authentication, permissions, or session state: the node's launch credential; the phone's Phone Access credential (the probe pairs it).
- Requirement-linked journeys or scenarios: API-10..API-20, API-30..API-33.
- DOM, screenshot, log, API, process, or other evidence to capture: frames of the Team/Org/agent streams, the raw trace lines, the Codex/AGY/LM Studio request logs, screenshots of the card, the refusal, the empty picker on the phone, probe receipts.
- Owned processes and temporary state to clean up: every spawned server, Nuxt dev server, Chromium, and the temp roots under `/tmp`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| a real phone | no device here | a real device's browser may differ from headless Chromium at 390 px | Yes (only the user's phone) | list for delivery |
| `test:electron` | not required: no `autobyteus-web/electron/` change on the branch | none | No | — |
| a real usage-limit failure on real Codex | no safe way to spend real quota (DEC-009) | the real Codex text may differ (ASM-001) | No | one real Codex run only when already exhausted; the card shows whatever the runtime says |
| macOS, signing and Docker steps of the release jobs | no macOS/Docker here | only the first real release shows them | No | recorded in API-42 |
| real Codex taking a continue request | the test vault holds an Anthropic key only (`pnpm test-vault status`: every other provider `MISSING`); a signed-in Codex needs the user's account | the scripted Codex follows the app-server protocol the product reads; a real Codex may differ in a detail | Yes (the user's account) | listed for delivery; real Claude is covered by `TFC-14` |
| the whole phone probe's media cases (`MSP-89`..`MSP-92`, `MSP-114`) | this container has no `ffmpeg` | none for this ticket (no media code changed) | No | FU-017 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Round 1, resolved in round 2: a stopped Org's units could not be continued (`not_accepted`; `switch_refused` "no live run on this node holds the agent") | was `Local Fix`; fixed by CRR-005 (IR-004: Continue admits, restores and delivers through the root kind's own message path) | `TFC-04`, `04d`, `04e`, `04f` now pass; controls `04c`, `04g`, `TFC-02/03` still pass (`API-10-turn-failure-continue-built-server-round2.log`) | closed |
| Round 1, resolved in round 2: a stopped Org's member rows could not read Error (the run-status answer was `not_found`) | was `Design Impact`; fixed by SR-013 (`orgUnitAgentsOf`) | `TFC-04b` passes; the phone's unit row reads Error after a stop and after a restart (`MSP-83-3`) | closed |
| **New (round 2, `Fail`):** "Switch and continue" for an Org's **direct agent unit** answers `switch_refused` "the run's record was not found", whether the Org is stopped (`TFC-04h`) or running (`TFC-04k`). The unit's `run_metadata.json` exists (`runtimeKind codex_app_server`, `containedIn {orgRunId, address}`, `pendingRuntimeSwitch null`) and the unit is not a standalone run ("listed as a standalone run: false"). `StandaloneInPlaceRuntimeSwitch.plan()` reads the run's record through `historyCatalogService.getCatalogRow`, which returns null unless the run is admitted as a *standalone* run, so a contained unit is refused. Continue on the same unit (`TFC-04`, `04d`) and Switch and continue on a Team unit's member (`TFC-04e`, `04f`) pass; the design walk says "switch on that unit root" | Preliminary `Local Fix` (implementation: the in-place switch's record lookup must accept a contained Org unit); `Design Impact` if the switch primitive was designed on a standalone-only catalog | `TFC-04h`, `TFC-04k` (`API-13-org-direct-unit-switch-refused-round2.txt` holds the failure messages with the unit's record) | Implementation engineer (failure-origin review confirms) |
| **New (round 2, `Fail`):** the phone's collapsed Team row never shows Error: `useMobileRunTree` holds run states only for unfolded Team and Org trees, so a collapsed Team row has no feed state and reads `offline` even while the Team is live and idle (`MSP-83-2`: `collapsedIdle offline`, `collapsedLive offline`, `collapsedStopped offline`); unfolded, the Team row and the lead's row read Error. The design (SR-008 walk row 1: "Phone, collapsed Team row of a live Team whose member's turn failed and whose run then stopped (the user's case) | Error"; VIS-016 "red dot on the Release Team"; UXJ-001) requires it | Preliminary `Local Fix` (web: the phone's list holds the run states of the rows it shows, as the desktop's `RunListRow` does through `useHeldRunStates`); `Design Impact` if SR-008's premise (the feed already reaches the collapsed row) is the gap | `MSP-83-2` (`API-30-msp83-final.log`, the case's `details`) | Implementation engineer, with the Solution Designer for the premise |
| **New (round 2, ambiguity):** the phone's Org row (collapsed or unfolded) reads `offline` while its unit's row reads Error (`MSP-83-3`: `orgRowCollapsedStopped offline`). The code builds the Org's own row from `entry.isActive` alone (`mobileRunListRows.ts` `topLevelRow`: Running or Offline); SR-013's walk says "the unit row and the Org row read Error", and the same design says "the web does not change" | `Requirement Gap` or `Design Impact`: is the Org's own row meant to read Error? (REQ-004 names run lists, run header and team member rows) | `MSP-83-3` (recorded, not asserted) | Solution Designer |
| **Fixed in round 2 (test infrastructure, not the product):** the scripted Codex reused turn ids after a restart (see the inventory row) | `Local Fix` (API/E2E-owned) | `msp83-run8` vs `msp83-run9` | done |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added: the built-server E2E file and the phone case module; updated: the phone probe's case registry)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: a case that fails is read for its cause before it is called a defect (the assertion is checked against the approved behavior first).
