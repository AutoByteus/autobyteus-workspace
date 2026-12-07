# API/E2E Execution Coverage Report — autobyteus-751

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/run-row-arrow-751/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/run-row-arrow-751/api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `tickets/in-progress/run-row-arrow-751/api-e2e-test-progress.md`
- Round and trigger: round 1; direct low-risk API/E2E after IR-001 (handoff from `/implementation_engineer`, 2026-12-07)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-14 (a second whole web suite) and a run of the phone probe's start-up fix (API-08b) were not run: on 2026-12-07 the user directed that validation stop at the change's risk, and neither proves anything about the arrow (reasons in their rows). API-08 ran the whole phone probe because TESTING.md's web row asks for it whenever the phone bundle includes changed code; the phone pages themselves do not use the changed rows (AC-010 is about `MobileRunRow.vue`, unchanged)
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751-api-e2e/tickets/in-progress/run-row-arrow-751/evidence/api-e2e/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | product `ca26ff5350` + my test commits (see each case) | macOS (Darwin 25.5.0, arm64), load 140-430 from other agents' work | Node v22.23.1, pnpm 10.28.2, vitest (NUXT_TEST, `--maxWorkers=2`) | own worktree `run-row-arrow-751-api-e2e` |
| ENV-2 | same | same | own `nuxt dev` + headless Chrome (probe-owned), fixture data, no backend | probe `--output-dir` under `/private/tmp/api751/probes/` |
| ENV-3 | ticket build of my tree at `0ab37c1f1f` (product = `ca26ff5350`) | same | packaged `AutoByteus.app` 1.5.15-beta.13 built by `pnpm build:electron:mac` from my worktree; isolated instance `iso-57594-53f4` (`--from-worktree`), embedded node | data root `/private/tmp/api751/desk/root`, HOME `/private/tmp/api751/desk/home`, launched under `env -i`; scripted AGY runtime (`ANTIGRAVITY_CLI_COMMAND` → `agy-failure-cli.mjs`, `AGY_FAKE_CASE=linked_skills`) in the root's `server-data/.env`; window 1000×640 CSS px, DPR 2.4; no node pairing (no credential stored, no keychain prompt) |
| ENV-4 | installed release 1.5.15-beta.13 (its release record is the base `127bc64358`) | same | `/Applications/AutoByteus.app` as isolated instance `iso-58907-df42` (`--app`), own profile and ports; the user's running app untouched | the same data root and runs as ENV-3 |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001..AC-008 (component level), QR-001 | Vue components | Reused IMP-02, IMP-04 | — | Pass | — | — | Ran on `d6aa025849`; `git diff --name-only d6aa025849 ca26ff5350` lists only ticket docs/evidence, and my commits touch only test files that these specs do not import. Also covered again by API-04 |
| API-02 | D-2 contracts, REQ-006 | typechecks, guards | Reused IMP-03, IMP-05, IMP-06 | — | Pass | — | — | Same commit argument; my commits change one `.mjs` probe (read by no typecheck) and one integration test whose types API-04c compiles |
| API-03 | AC-007 (stale tests) | all test layers | `rg` over `autobyteus-web/**/__tests__`, `tests/**`, `autobyteus-web/tests/e2e/**` for `run-list-row-chevron`, the arrow ids inside the row buttons, and `button` tag/role assumptions on `agent-org-team-row-*` | ENV-1 | Pass | — | no matches outside the rewritten specs | No stale assertion left; every probe line that clicks a changed arrow is in API-08..API-10 |
| API-04 | all (regression) | whole web suite | `cd autobyteus-web && pnpm exec cross-env NUXT_TEST=true vitest run --maxWorkers=2` | ENV-1 | Pass (in scope); 1 unrelated failure, fixed in API-04c | `API-04-web-test-nuxt.log.gz`, `API-04-web-test-nuxt-excerpt.txt`, `API-04b-voice-input-alone.log` | `Test Files  1 failed \| 857 passed \| 1 skipped (859)`; `Tests  1 failed \| 6724 passed \| 3 skipped (6728)`; the failure: `voice-input-extension.integration.test.ts` › "reports no speech, and hides the microphone at once…" → `ENOTEMPTY: directory not empty, rmdir '…/extensions/voice-input'` | Commit `7010782630`, load 356. Alone the file passed 2/2 but still printed `EXTENSION_FAILED … server/index.mjs?load=3 … Cannot find module` (API-04b). Cause and fix: API-04c |
| API-04c | — (whole-suite health) | voice-input integration test | Baseline fix `0ab37c1f1f`, then `pnpm exec cross-env NUXT_TEST=true vitest run tests/integration/voice-input-extension.integration.test.ts --maxWorkers=1`, 5 times | ENV-1 | Pass | `API-04c-voice-input-fixed.log` | five `Tests  2 passed (2)`; no `?load=3` and no `ENOTEMPTY` line (before the fix: one `EXTENSION_FAILED … ?load=3` line per run, API-04b) | Cause (traced with the Solution Designer): after EXTENSION_OFF, `transcribe` (`stores/voiceInput/localVoiceInput.ts` L70-74) fires an unawaited `refreshAvailability()` (product behavior); its list → `loadedPart(id)` ran after `afterEach`'s `stopAll()` cleared the loaded parts, so it loaded the server part again (`?load=3`) from the folder `fs.rm` was removing → ENOTEMPTY. Fix in the test only: the Apollo double records its lists and the teardown waits for them. PM decision: fixed here, not a follow-up (FU-751-03). In-suite proof: API-14 |
| API-05 | AC-004 (Org, Workspaces), AC-005, AC-007 (Org and Org Team rows), AC-008, QR-001 | real browser, trusted mouse and keyboard, real `WorkspaceAgentOrgHistoryCollection` + `AgentOrgRunMemberTree` on a fixture page | `cd autobyteus-web && node tests/e2e/agent-org-task-team-disclosure-probe.mjs --output-dir /private/tmp/api751/probes/ttrc-ticket-2`; red control: the two components replaced by their `127bc64358` versions for one run (`--output-dir …/ttrc-base-control`), then restored with `git checkout` | ENV-2 | Pass | `API-05-ttrc-probe/ttrc-ticket-2/{evidence.json,run.log,751-0*.png}`, `API-05-ttrc-probe/ttrc-base-control/{evidence.json,run.log}`, `API-05-ttrc-probe/ttrc-ticket-1-before-baseline-fix.evidence.json` | ticket: `Agent Org delegated Team disclosure browser probe passed.` and 11 scenarios `Pass` (B01-B08, 751-01..03); control: `API-TTRC-751-01` `Fail` (no `agent-org-team-disclosure-ssg-configured` on the base) | Run 1 (commit `04876201f4`'s parent) passed all 11 scenarios but failed on browser errors from the fixture's stale stub (Apollo missing field `taskWorkerTasks`, `/ws/projects` refused): test cause, fixed in baseline-fix commit `04876201f4`. 751-02: Tab from the Org Team row reaches its arrow, `:focus-visible` with a box-shadow ring (screenshot `751-02-org-team-arrow-focus-ring.png`); Enter and Space on the arrow fold/unfold and select nothing; Enter and Space on the row select it |
| API-06 | AC-007, AC-009 (fixture pages that render Workspaces Team rows and gained `toggleTeam`) | real components on fixture pages, headless Chrome | `cd autobyteus-web && node tests/e2e/<probe>.mjs --output-dir /private/tmp/api751/probes/fx-<probe>` under `env -i`, for `team-group-icon`, `team-activity-presentation`, `background-agent-renderer-contention`, `standalone-agent-error-stop` | ENV-2 | Pass (after two baseline fixes) | `API-06-fixture-probes/{fx-team-group-icon,fx-team-activity-presentation,fx-bgarc-6,fx-saes-3}/`; failures and diagnosis: `API-06-fixture-probes/failures-before-fix/`, `API-06-fixture-probes/run-1-all-four.log` | team-group-icon `B01`..`B04` `Pass`; `Team activity presentation browser probe passed.` (4/4); `Background contention browser probe passed.` (12/12); `Standalone Error Stop browser probe passed.` (`API-E2E-004-A`..`E` `Pass`) | Two probes failed for causes in the tests, each fixed in its own baseline-fix commit. **background-agent-renderer-contention** (`6c6f93851c`): (1) its `/ws/run-status` stub sent rows without `lastActivityAt`, required since autobyteus-688 C-8, and `parseRunStatusServerMessage` threw inside the WebSocket handler (ZodError), crashing the probe before cleanup and leaving its installed page in `pages/`, which I removed by exact name each time; (2) the app's start-up Voice Input read runs before the fixture page stubs `window.fetch` and reached the probe's generic GraphQL route (no `extensions`). Instrumented runs showed that read's `null` is what the store kept (`voiceInput: null` at generation 3), while a later read through the stub gives the item. The route now answers `GetExtensions` too. **standalone-agent-error-stop** (`e983e4d2b4`): the page rendered Nuxt's Error 500 (`Cannot read properties of undefined (reading 'selectedRunId')`) because, since autobyteus-688 `012a434a38`, `runTreeSummary` spreads `state.pendingMessages` when a run has no user message, and the fixture's contexts had none. Control: the same failure with this ticket's 8 product files at base (`saes-base-control.evidence.json`), so not caused by this change. It is the only fixture that calls `buildRunHistoryTreeNodes` directly |
| API-07 | AC-010 (decides API-08) | phone bundle | `pnpm -C autobyteus-web build:mobile-web`; `grep -l -- <id> dist-mobile/public/_nuxt/*.js` for `run-list-disclosure`, `agent-org-team-disclosure-`, `agent-org-run-disclosure-`, `workspace-team-run-disclosure`, `run-list-row-chevron` | ENV-1 | Pass | — (counts quoted here) | the four new ids: 1 file each (`Cad2555O.js`); `run-list-row-chevron`: 0 files | The phone bundle (`nuxt generate` of the whole app) includes the changed components, contrary to the implementation handoff's note that it imports no changed file → TESTING.md requires the whole phone probe (API-08) |
| API-08 | AC-010, RSK-001 (the three changed unfold loops) | the whole phone probe: production phone bundle served by a probe-owned node, real delegated/Team/Org/remote runs, plus the desktop `nuxt dev` comparison window | `cd autobyteus-web && env -i PATH=<node, nvm bin, system> HOME=<fresh> TMPDIR USER LANG node tests/e2e/mobile-shell-probe.mjs --output-dir=/private/tmp/api751/probes/msp-2` | ENV-2 (+ probe-owned alpha/beta nodes from `autobyteus-server-ts/dist`) | Pass | `API-08-phone-probe/{mobile-shell-probe.json,run.log,MSP-01-desktop-runs-view.png,MSP-02-desktop-tree.png}` | `mobile-shell probe: Pass`; 128 cases, all `Pass`, including MSP-02 (`mobile-shell-probe.mjs` L999 loop), MSP-124 (`mobile-definition-avatar-cases.mjs` L86), MSP-685-2 (`mobile-person-avatar-cases.mjs` L189); `"cleanup": {"frontendExited": true, "serversLeft": 0, "rootRemoved": true}` | 11:10-12:11, load 58-175. Run msp-1 never reached a case: my `env -i` PATH lacked the nvm bin folder (`spawn corepack ENOENT`). That crash also showed a probe defect: the unhandled spawn `'error'` ended the process before `finally`, leaving alpha, beta and 8 scripted-runtime children running. I stopped them by pid after 74 min and removed their root `mobile-shell-probe-D2DQ5t` by exact name. Fixed in the probe (API-08b) |
| API-08b | — (probe health) | phone probe start-up | Baseline fix `4510fe4deb`: a frontend spawn error now ends the wait and reaches `finally`; checked by reading the change | — | Not run (by decision) | — | — | Changes only the failure path of the probe's start-up; running it means a deliberate spawn failure and a 1-hour probe, which proves nothing about this ticket (user direction 2026-12-07 to stop testing beyond the change's risk) |
| API-09 | RSK-001 (probe lines implementation changed) | real stack: probe-owned node + `nuxt dev` + headless Chrome | `cd autobyteus-web && node tests/e2e/owner-scoped-file-reads-probe.mjs --seed-to <seed> --unrelated 0`, then `--from-seed <seed> --cases B-002,B-003`; `node tests/e2e/remote-runs-in-tree-probe.mjs --output-dir=…`; all under `env -i`, batch scripts `/private/tmp/api751/run-realstack{,-2}.sh` | ENV-2 (+ probe-owned node from `autobyteus-server-ts/dist`) | Pass (after two baseline fixes) | `API-09-real-stack/{osfr-check,osfr-check-4,rrit-2}/`, `API-09-real-stack/API-09-10-realstack{,-2}.log`, `API-09-real-stack/B-003-diagnosis.txt`, `DBG-*.png` | `B-002 Pass` (osfr-check); `B-003 Pass` (osfr-check-4, commit `99e861fdbf`); `remote-runs-in-tree probe: Pass` (rrit-2, `9ed3a7e9fa`) | **B-003** failed first: the arrow now only unfolds, so the member click is what opens the Org; the probe's Artifacts click, made while the Org was opening, was taken back when the panel settled on Messages (diagnosis: at 300 ms … 15 s the panel stays on Messages; a click after it settles shows the file, `DBG-3-artifacts.png`). The probe now waits for the settled view (`99e861fdbf`; my first wait read a tab label that never matched, osfr-check-2/-3). The take-back itself is FU-751-04. **RTP-03** failed on a stale assertion: it read the Task row's title line, hidden since autobyteus-500 `75ee688dad`; now reads the row's aria-label (`9ed3a7e9fa`) |
| API-10 | RSK-001, AC-004 (Org-arrow branches in probes) | real stack, as API-09 | `node tests/e2e/task-closure-tree-probe.mjs --cases BR-003,BR-007`; `stopped-delegator-views-probe.mjs --cases SDV-07`; `delegated-launch-defaults-probe.mjs --cases LRL-001..LRL-005` and `--cases AFS-001..AFS-003`; under `env -i` | ENV-2 (+ probe-owned node) | Pass | `API-10-real-stack/{tct-2,sdv,lrl,afs}/` | `Task closure tree probe: Pass` (BR-003, BR-007); `Stopped delegator views probe: Pass`; LRL `Summary: 5 Pass, 0 Fail`; AFS `Summary: 3 Pass, 0 Fail` | My first BR-007 run selected it without BR-003, which seeds it (my case selection); rerun with both |
| API-14 | API-04c in-suite proof | whole web suite on the final tree | — | — | Not run (by decision) | — | — | The voice fix changes one test file, proven alone 5 times (API-04c); the other commits after API-04 change probe files that the suite does not run. A second whole suite proves nothing about the arrow (user direction 2026-12-07) |
| API-11 | AC-001..AC-009, AC-011, QR-001, SCN-A1..A4 | packaged desktop (ticket build), real embedded node, real runs with delegated work, trusted mouse and keyboard over CDP | `pnpm -C autobyteus-web build:electron:mac`; `node scripts/isolated-app/cli.mjs start --from-worktree --data-root /private/tmp/api751/desk/root` under `env -i`; then `node evidence/api-e2e/API-11-desktop/desk-arrow-journey.mjs --worktree=<my worktree> --cdp=<control port> --backend=<backend url> --out=<dir> --phase=seed\|seed-project\|check --variant=ticket`. Steps R-00..R-11 (Runs view), W-00..W-06 (Workspaces), P-00..P-03 (Projects) | ENV-3 | Pass | `API-11-desktop/build-electron-excerpt.txt`; `API-11-desktop/ticket/{world.json,seed-ticket.json,seed-project-ticket.json,check-ticket.json,ticket-*.png,instance-start.json,instance-log-error-summary.txt}`; `API-11-desktop/ticket-harness-runs/run1..run4/check-ticket.json`; the driver `API-11-desktop/desk-arrow-journey.mjs` | `check/ticket: Pass (0 failures)`: 23 steps `Pass`, `browserErrors` `[]`. Arrow presses: Runs Agent `true,false,true` rows `2,0,2`; Team `false,true,false` `0,3,0`; stopped Team `0,2,0`; Org `0,4,0`; Org's Team (member selected) `0,2,0`; delegated Team under the Agent run `1,3,1` and under the Team run `0,2,0`; Workspaces Team/stopped Team/Org `2,0,2`, Org's Team `0,2,0`; Projects stopped/running Team `0,2,0` / `2,0,2`; every one `openAndSelectionUnchanged: true`. R-06/R-07: the selected Team and the selected Org, folded by the arrow, stay `false` with `0` rows through a live message, then unfold. R-10/W-05: Shift+Tab from the row lands on the arrow, `focusVisible: true`, ring `rgb(99, 102, 241) 0px 0px 0px 2px`; Enter then Space fold and unfold; labels `Expand Marketing Team`, `Collapse Delivery Org`, `Collapse Plan the launch.` | Build: `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `Build completed`, exit 0. Runs 1-3 failed only on my driver (all fixed in the driver, no product change): a fold removes the selected member's row from the DOM, so comparing the selected marks while folded is wrong (now: same route, marks a subset while folded, all back after); a row count that also counted an always-shown sibling; a strict-mode locator; the Runs view shows the newest five, so the driver presses "Show older" as a user does; an open Org restores its focused member, so "open" is read from the route. Instance log errors are server notices from the scripted runs (`Memory file missing … raw_traces_manifest.json`, a Prisma update banner), the same on the base (API-12) |
| API-12 | AC-011 (base reproduction), AC-009 (before), AC-007 (row clicks unchanged) | installed release 1.5.15-beta.13 = base | `node scripts/isolated-app/cli.mjs start --app /Applications/AutoByteus.app --data-root /private/tmp/api751/desk/root` under `env -i`; the same driver `--phase=check --variant=base` (records, does not assert) | ENV-4 | Pass (reproduced) | `API-12-desktop-base/{check-base.json,base-*.png,compare-{runs,workspaces,projects}-default.png,instance-start.json,instance-log-error-summary.txt}` | Runs view Team, stopped Team, Org arrows: `expanded` `false,false,false`, rows `0,0,0` (R-02..R-04: the arrow does nothing); selected Team/Org stay `true` with rows after a click (R-06, R-07); Workspaces stopped Team arrow changes the route to `#/workspace` (W-01: opens the run), Projects the same (P-01); the Org's Team arrow changes `memberAddress=/manager` → `/squad` (R-08: selects the Team). Same on both builds: Agent arrow (R-01 `2,0,2`), delegated Team rows (R-09), Workspaces Org row click (W-06 `orgExpanded` `true,true` on both). Geometry: every arrow 14×14 at the same x on both builds (Runs x=8; Workspaces/Projects x=32); labels at the same x (`compare-*.png`) | Base arrow = a `span` (Runs Team/Org) or an `svg` inside the row button (Workspaces/Projects/Org Team); ticket = a `button` of the same box. The ticket's Workspaces/Projects row button starts after the arrow (x=50 instead of 32), the label stays where it was |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (Team arrow, Runs view) | Yes | API-01, API-11 (R-02, R-03, R-06), API-12 (base: arrow does nothing) | Proven | — |
| AC-002 (Org arrow, Runs view) | Yes | API-01, API-05, API-11 (R-04, R-07), API-12 | Proven | — |
| AC-003 (Agent arrow unchanged) | Yes | API-01, API-11 (R-01), API-12 (same on base) | Proven | — |
| AC-004 (Workspaces/Projects arrows) | Yes | API-01, API-05, API-11 (W-01..W-04, P-01..P-03), API-12 (base opened the run), API-10 | Proven | — |
| AC-005 (Org's own Team arrow) | Yes | API-01, API-05 (751-01), API-11 (R-08, W-04), API-12 (base selected the Team) | Proven | — |
| AC-006 (nested arrows unchanged) | No | API-01, API-11 (R-09), API-12 | Proven | — |
| AC-007 (row clicks unchanged) | Yes | API-01, API-03, API-05, API-06, API-11 (W-06), API-12 | Proven | — |
| AC-008 (keyboard, focus ring, labels) | Yes | API-01, API-05 (751-02), API-11 (R-10, W-05) | Proven | — |
| AC-009 (same place and size) | No | API-11 + API-12 screenshots and geometry (every arrow 14×14 at the same x) | Proven | — |
| AC-010 (phone chevrons) | No | API-07, API-08 (MSP-02, MSP-124, MSP-685-2) | Proven | — |
| AC-011 (isolated desktop + base) | Yes | API-11, API-12 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | API-01, API-05, API-11, API-12 | — | — |
| Changed-boundary execution directness | 90% | 98% | API-05 (real browser), API-11 (packaged app, trusted input) | — | — |
| Cross-boundary integration realism and mock gap | 85% | 96% | API-09, API-10, API-11 (real node, real runs) | scripted runtime, no paid inference (not part of this change) | — |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | API-11 (isolated instance), API-06 fixtures repaired | — | — |
| Failure, edge-case, lifecycle, and recovery evidence | 85% | 95% | API-11 R-06/R-07 (fold survives a live message), stopped and running runs | — | — |
| User-surface, browser, and desktop-shell confidence | 85% | 97% | API-05, API-08, API-11 | the shell itself did not change | — |
| Durable regression coverage quality and relevance | 90% | 95% | IMP specs, API-TTRC-751-01..03 | — | — |

- Overall post-repository confidence: 87%
- Overall final confidence: 96%
- Calculation method: the lowest-weighted judgment per category, overall = mean of the categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: FU-751-04 (an Artifacts click made while an Org opens is taken back; not caused by this change, recorded)

## Broader Validation Decision (Mandatory)

- Decision: `Required` (AC-011 names an isolated desktop instance with a base reproduction)
- Execution mode: `Browser` (API-05, API-06, API-09, API-10), `Project Desktop Validation` (API-11, API-12)
- Confidence gap or residual risk it addresses: the arrows in the real app with real runs and live updates; the probes whose arrow clicks changed meaning (RSK-001)
- Browser validation needed: yes, the change is renderer behavior; trusted mouse and keyboard
- Note for the process: the change is renderer-only; under a validation sized by the change's risk, API-05 plus API-11's equivalent in a browser would have been enough. The desktop instance was run because AC-011 asks for it

## Desktop Application Validation

- Approach executed: packaged ticket build as an isolated instance (API-11) and the installed release as a second isolated instance on the same data root (API-12), driven over CDP with trusted input
- Web-equivalent behavior: API-05, API-11; shell-specific or lifecycle behavior: none changed
- Effect on any already-running desktop application: `None` (own profile, ports and data root; no node pairing, no keychain prompt)
- Behavior not directly proven and its confidence consequence: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the decorative chevron span and the row-click fold path for arrows are removed, not kept beside the new buttons)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/agent-org-task-team-disclosure-probe.mjs` | Updated (baseline fix `04876201f4`: the GraphQL stub answers `taskWorkerTasks`, `/ws/projects` is routed) | API-05 | — |
| `autobyteus-web/tests/e2e/agent-org-task-team-disclosure-probe.mjs` | Added API-TTRC-751-01..03 (`7010782630`) | API-05 | — |
| `autobyteus-web/tests/integration/voice-input-extension.integration.test.ts` | Updated (baseline fix `0ab37c1f1f`: teardown waits for in-flight extension lists) | API-04, API-04c | — |
| `autobyteus-web/tests/e2e/background-agent-renderer-contention-probe.mjs` | Updated (baseline fix `6c6f93851c`: `lastActivityAt`, `GetExtensions` answer) | API-06 | — |
| `autobyteus-web/tests/e2e/fixtures/standalone-agent-error-stop.page.vue` | Updated (baseline fix `e983e4d2b4`: `pendingMessages`) | API-06 | — |
| `autobyteus-web/tests/e2e/remote-runs-in-tree-probe.mjs` | Updated (baseline fix `9ed3a7e9fa`: Org title from the row's aria-label) | API-09 | — |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated (baseline fix `4510fe4deb`: cleanup after a frontend spawn error) | API-08b | — |
| `autobyteus-web/tests/e2e/owner-scoped-file-reads-probe.mjs` | Updated (`99e861fdbf`: B-003 waits for the settled Org view) | API-09 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route)
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider (AGY runtime) | scripted runtime (`agy-failure-cli.mjs`, `AGY_FAKE_CASE=linked_skills`) | the change is in the run list, not inference | none for this change |
| Node backend (API-05, API-06) | fixture routes and stubs | renderer-only probes | covered by API-09..API-11 on a real node |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated instances `iso-57594-53f4`, `iso-58907-df42` | Yes | stopped with `--keep`, then their data root removed by exact name | Done |
| `/private/tmp/api751/` (desktop root and home, probe outputs, probe homes, logs, batch scripts) | Yes | evidence copied to the ticket, then removed by exact name | Done |
| msp-1's orphaned alpha/beta servers and their root `mobile-shell-probe-D2DQ5t` | Yes | stopped by pid, root removed by exact name | Done |
| Pages installed by crashed fixture probes in `autobyteus-web/pages/` | Yes | removed by exact name | Done |
| Probe-owned stacks (API-05..API-10) | Yes | each probe's own cleanup receipt | `serversLeft: 0` / frontend exited |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: the product change is `d6aa025849`; my branch adds test commits only (`7010782630`, and the baseline fixes `04876201f4`, `0ab37c1f1f`, `6c6f93851c`, `e983e4d2b4`, `9ed3a7e9fa`, `4510fe4deb`, and `99e861fdbf`). Follow-ups: FU-751-03 fixed in this ticket; FU-751-04 recorded (non-urgent)
