# API/E2E Coverage Investigation — autobyteus-751

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `tickets/in-progress/run-row-arrow-751/requirements-doc.md` (SR-001, Approved)
- Investigation Notes: `tickets/in-progress/run-row-arrow-751/investigation-notes.md`
- Solution Revision Record: `tickets/in-progress/run-row-arrow-751/solution-revision-record.md` (SR-001)
- Design Spec (required on every route): `tickets/in-progress/run-row-arrow-751/design-spec.md` (SR-001, Ready; Small / Low)
- Supplemental Task Artifacts: `evidence/repro/RunListRow.arrow-751.repro.spec.ts` (now durable as `autobyteus-web/components/runList/__tests__/RunListRow.arrow-751.spec.ts`); `follow-ups.md` (FU-751-01, FU-751-02)
- Design Review Report: `N/A — not applicable` (direct Small / Low route)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `tickets/in-progress/run-row-arrow-751/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `tickets/in-progress/run-row-arrow-751/implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable` (direct route)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `tickets/in-progress/run-row-arrow-751/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation complete, direct API/E2E (handoff from `/implementation_engineer`, 2026-12-07)
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file
- Validated product commit: `ca26ff5350` (code `d6aa025849`, base `origin/personal` `127bc64358`); my test commits on top in my own worktree, branch `codex/autobyteus-751-api-e2e`

## Current Requirement And Design Basis

Every run row that shows an arrow, in the Runs, Workspaces and Projects views, gets an arrow that is its own button and only folds or unfolds the rows under it (REQ-001..REQ-004), is a keyboard control with `aria-expanded` and a name (REQ-006), keeps its size and place (REQ-008), while row clicks stay exactly as before (REQ-007) and the arrows that already only folded keep doing so (REQ-005: Runs-view Agent run, nested rows, phone). Design D-1 (Runs view `RunListRow.vue`), D-2 (`toggleTeam` on both section-state contracts), D-3 (Workspaces/Projects Team run and Org run arrows beside the row button), D-4 (an Org's own Team row becomes a `div role=treeitem` with an arrow button). Renderer only; no data, server or GraphQL change. Escalation trigger: a reveal or watcher overwriting a fold after an arrow click in a supported flow (beyond RSK-002), or a probe needing the arrow to open a run → `Design Impact`.

## Supported Scenarios And Real Usage

- Designer scenarios covered (`SCN-*`): SCN-001..SCN-007.
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - SCN-A1: keyboard-only user Tabs from an Org Team row to its arrow (the arrow is now a focusable child of a focusable treeitem) and presses Enter/Space — trigger: real keyboard. Risk: the row's own Enter/Space handlers also firing (bubbling).
  - SCN-A2: user folds a *selected* Team/Org run with its arrow while the run is open and live (stream updates arrive) — trigger: arrow click on the open run. Risk: the open view's reveal/watchers re-unfolding it (design escalation trigger, RSK-002).
  - SCN-A3: a stopped Team run (history, not live) folded/unfolded with the arrow — the member tree is read from history.
  - SCN-A4: Projects view: a run shows under a Project only when it was started under it (`projectId`); the Projects projection lists no Org runs (`projectRunsProjection.ts` sets `agentOrgDefinitions: []`). So AC-004 in the Projects view is the Team run arrow (and the Agent run rows, which have none); the Org run arrow there is not a reachable scenario. Trigger: Team runs started with the Project's id.
- Designer scenarios recorded as `Technically Possible but Unsupported/Contrived`: none.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-002 Runs-view Team arrow | Changed (dead → fold only) | REQ-001, D-1 | Component spec (reused IMP-02, API-01) + desktop journey (API-11) + base reproduction (API-12) |
| BEH-003 Runs-view Org arrow | Changed (dead → fold only) | REQ-002, D-1 | Same |
| BEH-004 Workspaces/Projects Team run arrow | Changed (row click → fold only) | REQ-003, D-3 | Component spec (reused) + desktop journey (API-11) + fixture probes that render the Team row (API-06) |
| BEH-005 Workspaces/Projects Org run arrow | Changed (row click → fold only) | REQ-003, D-3 | Component spec (reused) + new durable browser case API-TTRC-751-03 (API-05) + desktop journey |
| BEH-006 Org's own Team row arrow | Changed (row click → fold only; row becomes `div treeitem`) | REQ-004, D-4 | Component spec (reused) + new durable browser cases API-TTRC-751-01/02 (API-05) + desktop journey |
| BEH-001, BEH-007 | Preserved | REQ-005 | Reused specs; existing fixture probe cases B01-B08 (nested delegated Team arrows); desktop journey |
| BEH-008 row clicks | Preserved | REQ-007 | Reused specs; API-05 row-click assertions; desktop journey; existing probes that click rows |
| BEH-009 phone | Preserved | REQ-005, AC-010 | Phone bundle content check (API-07): the bundle holds the changed components (chunk with all four new arrow ids), contrary to the implementation handoff's note → whole phone probe (API-08) |
| Probes that click the arrows (RSK-001) | Changed (6 probe files) / behavior changed (5 probes) | Implementation handoff probe table | Rerun the cases that reach the changed lines (API-09, API-10) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | 5 row components, 2 section-state contracts | Component specs (Vue Test Utils, happy-dom) | Native keyboard activation and focus; real stores and watchers | Browser probe (fixture) + real stack |
| Browser integration / user journey | Yes | Click/keyboard on the arrows in a real browser | None durable before this round for D-1/D-3/D-4 arrows | Trusted input, nested interactive content, focus ring | Fixture browser probe (durable) |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | Left panel in the packaged app (production bundle) | — | Production build, real node data (Agent/Team/Org with delegated work), real reveal watchers | Isolated desktop instance (AC-011) |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No (`Not Affected`) | — | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751` (implementation's; not used for runs); my own worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751-api-e2e` (`git worktree add` at `ca26ff5350`, branch `codex/autobyteus-751-api-e2e`)
- Project type and runtime stack: pnpm monorepo; Nuxt 3 / Vue renderer (`autobyteus-web`), Electron desktop, Node server (`autobyteus-server-ts`); Node v22.23.1, pnpm 10.28.2
- Project testing guideline path(s): `TESTING.md` (root); `AGENTS.md` (root), `autobyteus-web/AGENTS.md`; `docs/isolated-app-instances.md`
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths: `None`. `git diff --name-only 127bc64358...ca26ff5350` lists only `autobyteus-web/components/**`, `autobyteus-web/tests/e2e/**`, `docs/design-cases.md` and ticket files; no lockfile, manifest, tsconfig, baseline, script, generated, contract, SDK or workflow path, and no new cross-package import. Fresh-start build: not required.
- Required environment variables or secrets available: `N/A` (no provider keys needed; scripted AGY runtime only)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Test layers, Choosing the path | Layers | Renderer UI → web unit tests + a browser probe; a full real-product journey → isolated desktop instance |
| `TESTING.md` § Cheap gates and whole suites | Whole suites once per ticket | web source → `test:nuxt`; the whole phone probe when renderer code the phone bundle includes changed (API/E2E); guards (any change) |
| `TESTING.md` § Rerun by impact | Reuse | implementation's IMP-02/03/05/06 ran on `d6aa025849`; `ca26ff5350` adds only ticket docs/evidence → reused |
| `TESTING.md` § Environments (Machine load, Clean environment) | Safety | one heavy run at a time, `--maxWorkers=2`, `uptime` first; servers under `env -i`; never the user's app or data |
| `TESTING.md` § Browser probes, Rules 1-6, 9 | Probes, isolated instances | fresh `--output-dir`; probes fail on browser errors; `isolated-app start/stop`; fix every failure, find its cause |
| `docs/isolated-app-instances.md` | Isolated desktop instance | `pnpm --silent isolated-app start --build | --from-worktree | --app`, `--data-root`; data root's `server-data/.env` gives the embedded node its settings |
| `autobyteus-web/electron/server/serverRuntimeEnv.ts` | Isolated server env | isolated server: baseline env + login-shell PATH + the data root's `.env` |
| `autobyteus-web/electron/nodeAccess/nodeCredentialAttacher.ts` | Credential | the window's own `http(s)`/`ws(s)` requests to its node carry the credential: seed through the window, never read the credential |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Install + build | own worktree | `CI=true pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild`; `pnpm -C autobyteus-web exec nuxt prepare`; `pnpm -C autobyteus-server-ts build` | one heavy run at a time | exit 0 | worktree removed after delivery |
| Fixture browser probes | `autobyteus-web` | `node tests/e2e/<probe>.mjs --output-dir <fresh>` | own Nuxt dev, headless Chrome, no backend | probe result line | probe's own finally (cleanup receipt) |
| Real-stack probes | `autobyteus-web` | package scripts, launched under `env -i PATH HOME=<fresh> TMPDIR USER` | own `dist/app.js` + Nuxt dev + Chrome, scripted AGY | probe result | probe's own finally |
| Phone bundle | `autobyteus-web` | `pnpm -C autobyteus-web build:mobile-web` | heavy build | exit 0 | build output only |
| Packaged desktop (ticket) | own worktree | `pnpm build:electron:mac`, then `node scripts/isolated-app/cli.mjs start --from-worktree --data-root <own>` (under `env -i`, fresh HOME) | heavy build | `start` JSON | `isolated-app stop <id>` |
| Installed desktop (base 1.5.15-beta.13) | — | `pnpm --silent isolated-app start --app /Applications/AutoByteus.app --data-root <same own root>` | the user's installed app binary, isolated profile and own data root; the user's running app untouched | `start` JSON | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agent run with delegated work, Team run (running / stopped), Org run with an own Team and delegated work | Public GraphQL + run sockets from the instance window, scripted AGY CLI (`autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`, `CALL_TOOL:` → real `delegate_task`) given to the embedded node through its own data root's `server-data/.env` | own data root under `/private/tmp/api751`; no provider, no keys; never `~/.autobyteus` | data root removed at the end |
| Fixture probes | in-page fixtures | no backend | probe-owned |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `components/runList/__tests__/RunListRow.arrow-751.spec.ts` (new by implementation) | Agent/Team/Org arrow folds, button, label, `aria-expanded`, `aria-controls` | AC-001..003, AC-008 | Still Valid | IMP-01 (fails on base 4/6), IMP-02 | Reuse IMP-02 |
| `RunListRow.org.spec.ts`, `WorkspaceAgentOrgDisclosure.spec.ts`, `RunSectionPanel.spec.ts` (rewritten by implementation) | Fold-only arrows; row clicks unchanged | AC-004, AC-005, AC-007 | Still Valid | IMP-02; read against REQ-003/004/007 | Reuse IMP-02 |
| `ProjectsRunsTree.spec.ts`, `WorkspaceHistoryGroupArchiveHeaders.spec.ts`, `WorkspaceHistoryWorkspaceSection.spec.ts` (harness `toggleTeam`) | Unchanged intents | — | Still Valid | IMP-02 | Reuse |
| Every other web spec | — | — | Still Valid unless the whole suite shows otherwise | — | API-04 whole `test:nuxt` |
| `tests/e2e/agent-org-task-team-disclosure-probe.mjs` B01-B08 | Delegated Team rows in the Org tree fold with their own arrow; mounted Org Team row click selects and folds | AC-006, AC-007 (row click of an Org Team row) | Still Valid; harness gap found (browser errors from unanswered `taskWorkerTasks` / `/ws/projects`) | API-05 run 1 | Baseline fix (own commit) + add 751 cases |
| `team-group-icon-probe.mjs`, `team-activity-presentation-probe.mjs`, `background-agent-renderer-contention-probe.mjs`, `standalone-agent-error-stop-probe.mjs` | Render Workspaces Team rows / fixture pages that gained `toggleTeam` | AC-007, AC-009 | Still Valid (expected) | Read | Rerun (API-06) |
| Probes changed by implementation: `owner-scoped-file-reads` (B-002), `delegated-launch-defaults` (`openTeamRun`, used by LRL/AFS/DCR/…), `remote-runs-in-tree` (group loop), `mobile-shell-probe` L999, `mobile-definition-avatar-cases`, `mobile-person-avatar-cases` | Unfold loops/locators adjusted to the new DOM | RSK-001 | Still Valid (expected) | Implementation probe table; IMP-07/08 static only | Rerun the cases that reach the changed lines (API-09, API-10) |
| Probes whose arrow branch now behaves differently: `task-closure-tree` BR-007, `owner-scoped-file-reads` B-003, `stopped-delegator-views` SDV-07, `agent-settings-focused` AFS-001..003, `large-runs-load-less` LRL-001..005 | Org arrow clicks now only unfold (before: opened, or never matched) | RSK-001 | Still Valid (expected) | Implementation probe table | Rerun (API-10) |
| Probes that click `agent-org-team-row-*` (row unchanged in id, click, keys) | Row semantics | AC-007 | Still Valid | Read: no probe asserts the row's tag or `button` role (`grep` for `button[role`, `getByRole('button'` near Org rows, `tagName`) | Covered by AFS/API-05 row-click assertions; not rerun individually |
| Phone `MobileRunRow` coverage (phone probe) | Phone chevrons fold only | AC-010 | Still Valid | — | API-07 decides API-08 |
| `tests/integration/voice-input-extension.integration.test.ts` | Voice Input install, dictation, EXTENSION_OFF hides the microphone | — (unrelated area) | Needs Update (test-caused whole-suite failure: teardown races the store's unawaited refresh) | API-04, API-04b; cause traced with the Solution Designer | Baseline fix (own commit), API-04c; FU-751-03 fixed in this ticket by PM decision |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001..AC-008 (component level) | Vue components | Reused | IMP-02 (and IMP-04) | Ran on `d6aa025849`; `git diff --name-only d6aa025849 ca26ff5350` lists only ticket docs/evidence; log header and `Tests 391 passed` line present |
| API-02 | contracts (D-2) | typechecks, guards | Reused | IMP-03, IMP-05, IMP-06 | Same commit argument; my own test commits touch only an `.mjs` probe that no typecheck reads |
| API-03 | AC-007 (stale tests) | all test layers | Existing Test (static) | Search specs and probes for the removed shapes: `run-list-row-chevron`, the arrow ids inside the row buttons, `button` tag/role assumptions on `agent-org-team-row-*` | TESTING "A behavior removed or replaced" |
| API-04 | all (regression) | whole web suite | Existing Test | `pnpm exec cross-env NUXT_TEST=true vitest run --maxWorkers=2` in `autobyteus-web` | Once per ticket (web source changed) |
| API-04c | — (whole-suite health) | voice-input integration test | Existing Test (baseline fix) | the file alone 5 times after the fix; no `?load=3` line | TESTING Rule 9 point 2, PM decision on FU-751-03 |
| API-05 | AC-004 (Org), AC-005, AC-007, AC-008, QR-001 | real browser, trusted input, production Org collection + member tree | Durable | `node tests/e2e/agent-org-task-team-disclosure-probe.mjs --output-dir <fresh>` with new cases API-TTRC-751-01..03; red control with the two components reverted to base for one run | Durable real-browser regression for D-3 (Org) and D-4 incl. keyboard |
| API-06 | AC-007, AC-009 | fixture probes rendering Workspaces Team rows | Existing Test | `test:e2e:team-group-icon`, `team-activity-presentation`, `background-agent-renderer-contention`, `standalone-agent-error-stop` probes | Their rows or fixture pages changed |
| API-07 | — | phone bundle content | Existing Test | `pnpm -C autobyteus-web build:mobile-web`; grep `dist-mobile/public/_nuxt/*.js` for `agent-org-team-disclosure-` / `run-list-disclosure` | Decides the whole phone probe (TESTING) |
| API-08 | AC-010, RSK-001 | phone probe (+ its desktop L999 / avatar cases) | Existing Test | whole `test:e2e:mobile-shell` under `env -i` when API-07 finds a changed file in the bundle; otherwise only the cases holding the changed loops | TESTING whole-suite rule; changed probe lines |
| API-09 | RSK-001 | real-stack probes with changed lines | Existing Test | `owner-scoped-file-reads` B-002,B-003 (seed + check); `remote-runs-in-tree` (whole) | Implementation changed these lines; not run |
| API-10 | RSK-001, AC-004 | real-stack probes whose Org-arrow branch changed | Existing Test | `task-closure-tree` BR-007; `stopped-delegator-views` SDV-07; `large-runs-load-less` (LRL-001..005); `agent-settings-focused` (AFS-001..003) | Arrow now only unfolds; escalation trigger check |
| API-11 | AC-001..AC-009, AC-011, SCN-A2/A3 | packaged desktop (ticket build), real node, scripted runs | Journey | isolated instance of this worktree's build; seed through the window; drive Runs, Workspaces, Projects views with trusted mouse/keyboard; DOM/state assertions + screenshots | AC-011 and the founder's success definition (desktop) |
| API-12 | AC-011 (base reproduction), AC-009 (before) | installed release 1.5.15-beta.13 (= base release) | Journey | isolated instance of `/Applications/AutoByteus.app` on the same data root; same clicks | Reproduction on base; before screenshots |
| API-13 | — | fresh-start build | Not Required | — | No build-input path changed |
| API-14 | all (regression), API-04c proof | whole web suite on the final committed tree | Not Required (decided 2026-12-07) | — | The commits after API-04 change one test file (proven alone, API-04c) and probe files the suite does not run; user direction to stop at the change's risk |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-05 | `autobyteus-web/tests/e2e/agent-org-task-team-disclosure-probe.mjs` API-TTRC-751-01..03 | The component specs use synthetic keyboard events; only a real browser proves native button activation, Tab reachability inside a focusable treeitem, focus ring, and that no row action fires |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04c | `tests/integration/voice-input-extension.integration.test.ts` | The Apollo double records each list; `afterEach` waits for them before `app.close()`/`stopAll()`/`rm` (baseline fix, own commit) | Cause: after EXTENSION_OFF the store's `refreshAvailability()` is not awaited (product behavior); a list still running after `stopAll()` loaded the server part again (`?load=3`) from the folder being removed → ENOTEMPTY |
| API-05 | `agent-org-task-team-disclosure-probe.mjs` | Answer `taskWorkerTasks` and route `/ws/projects` (baseline fix, own commit) | Cause: the fixture's GraphQL stub answered `{}` for the Task worker read (Apollo "missing field") and `/ws/projects` had no route; both reads predate this ticket (autobyteus-260 and the Projects feed) |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron (packaged), renderer = the Nuxt app's production bundle, embedded node.
- Testing guideline used: `TESTING.md` Rules 1-5; `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the whole change (renderer components). Shell-specific behavior: none.
- Chosen approach: AC-011 names the isolated desktop instance; it also gives the production bundle and a real node with real Agent/Team/Org runs and delegated work, which no fixture gives. Base: the installed 1.5.15-beta.13 release (its release record is the ticket's base commit) on the same data root.
- How the run avoids disturbing the running desktop app: `isolated-app` instances only (own ports, profile, data root under `/private/tmp/api751`, own process group), launched under `env -i` with a fresh HOME; no credential is stored (no node pairing), so no keychain prompt.

## Live Environment And Fixture Plan

- Startup order: build the packaged app (`pnpm build:electron:mac`); `isolated-app start --from-worktree --data-root <own>` to create the data root; stop; append `ANTIGRAVITY_CLI_COMMAND=<wrapper>` and `AGY_FAKE_CASE=linked_skills` to `<root>/server-data/.env`; start again.
- Seed data (driver `evidence/api-e2e/API-11-desktop/desk-arrow-journey.mjs --phase=seed`), through the window's own GraphQL/WebSocket calls: a workspace folder; agents Project Task Manager, Campaign Lead, Release Notes Writer, Fact Checker; Teams "Docs Review Team" (reviewer + editor) and "Marketing Team" (lead + writer); Org "Delivery Org" (manager, writer, squad = an own Team); runs: an Agent run that delegates to `/release_notes_writer` and `/docs_review_team`; a running Team run whose lead delegates to `/docs_review_team`; a stopped Team run; an Org run whose manager delegates to `/writer`; a Project "Docs Site Launch" holding the folder, with a running and a stopped Team run started under it (`--phase=seed-project`).
- Journeys (Runs, Workspaces, Projects views): per view, each arrow kind: fold/unfold twice; selection, route and center view unchanged; status unchanged; keyboard Tab/Enter/Space on the new arrows; row clicks unchanged; geometry and screenshots.
- Evidence: driver output JSON, screenshots, instance log excerpts.
- Cleanup: `isolated-app stop` for each instance; remove the data root and scratch HOME by exact name.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Signing/notarization of the desktop build | Not touched by the change | None | No | — |

## Ambiguities Or Reroute Triggers

None at planning time.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added and updated: API-05)
- Reroute Required Before Validation Execution: `No`
- Notes: one heavy run at a time; load was 49-200 on 10 cores during the round (other agents' work).
