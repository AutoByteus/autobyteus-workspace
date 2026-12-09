# API/E2E Execution Coverage Report — autobyteus-80

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/application-runs-delete-and-status-80/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 2, Code Reviewer CRR-006 test-code review Fail with three API/E2E Local Fixes (TR-001, TR-003, TR-004; no source, design or requirement impact). Round 1 was CRR-005 Pass (code `db89ac26d3`), replacing CRR-002 and its CRR-003 withdrawal
- Prior round reviewed: round 1 (API-REV-001, Pass 94.6%). Round 2 reruns only ARD-01…03 and API-80-06, as the reviewer asked; every other round-1 case stands (no source change since `db89ac26d3`: `git diff --name-only db89ac26d3 HEAD` outside `tickets/` lists only this round's test files)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - Round 2: ARD-03 records the member status it read (`ARD-03.memberStatusShown`), because the 600-character frame note cuts off before `agent_statuses`.
  - API-80-04 dropped before it was kept (see the investigation's Durable Coverage To Remove): a real node gives no way to make a launch fail after Lead Radar's own checks; AC-003 rests on IMP-08 and API-80-01's second delete.
  - WS-01 started on `e7ebf6a440` and the worktree moved to `db89ac26d3` (and `dist` was rebuilt) while it ran; WS-01b…e rerun what that reached (Rule 9).
  - Lead Radar's whole studio UI file is red on the older cases (pre-existing, FU-012); UI-80-01/02 were judged on their own runs and the whole-file run.
  - A base build (`1b9c6c9737`, separate worktree `/root/.autobyteus-e2e/a80/base`) was added as the control for API-80-08's API-17 failure.
  - The base build also served as the control for UI-80-03 (the team-status gap ASM-001 names, before the fix).
  - UI-80-03 ran as a temporary probe, not durable coverage: Brief Studio is not Lead Radar's to test, and the platform repository has no browser-against-built-node harness; ARD-03 is the durable node-side check.
  - AC-009's "+", Stop and read-only settings checks were added to UI-80-02 during the round (run 7 and run 9).
  - LIVE-01, LIVE-01b and LIVE-02 were added to target the live-model gap: the scripted suites run only the native runtime, and Lead Radar's default runtime is Codex. The Codex account's quota is spent until 2026-12-10 08:49, so no model turn ran; LIVE-01b records what the node sends Codex instead. LIVE-02 tried Claude with the test vault's key, which the provider rejects (FU-014).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/evidence/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | autobyteus-80 `db89ac26d3` (server `dist` built 2026-12-09T13:09Z) + this round's test files | Linux arm64 container, root, `/.dockerenv` present | Node v22.23.5, pnpm 10 (`/root/.autobyteus-e2e/bin`), built server, scripted AGY CLI, LM Studio stand-in | `env -i` with a fresh `HOME` per run; test-owned data roots; no provider keys |
| ENV-2 | Lead Radar `932b5ca` + this round's test files; server as ENV-1 | as ENV-1 | Lead Radar `dist/importable-package` built 2026-12-09T12:05Z with the published devkit/SDK **0.1.1** of the shared install; harness scripted model (LM Studio stand-in) and Tavily stand-in | API-80-01…07 under `setpriv --bounding-set=-dac_override,-dac_read_search --inh-caps=-dac_override,-dac_read_search`; Codex login only for the node's readiness check |
| ENV-3 | ENV-2 + studio web `autobyteus-80/autobyteus-web` at `db89ac26d3` | as ENV-1 | `nuxt dev` (Lead Radar `studio-web.ts`), headless Chromium | 1440x1100, `en-US`, UTC; the node's credential sent as the desktop does |
| ENV-4 | base `1b9c6c9737` (worktree `/root/.autobyteus-e2e/a80/base`, built 2026-12-09T13:4xZ, the same install) | as ENV-1 | built server of the base | control only (API-80-08; UI-80-03 with the ENV-3 web) |
| ENV-5 | fresh clone of `db89ac26d3` | as ENV-1 | the workflow's install and build commands only | FS-01, FS-02 |
| ENV-6 | autobyteus-80 `db89ac26d3` built server; Lead Radar `932b5ca` `dist` | as ENV-1 | real `codex app-server` (`/usr/bin/codex`), the Codex login linked into a throwaway `CODEX_HOME`; Tavily stand-in, synthetic key | LIVE-01, LIVE-01b; for LIVE-01b `CODEX_APP_SERVER_COMMAND` points at the recording wrapper |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AE-R01 | all (unit/integration), AC-013, AC-016, AC-018, AC-010 | server unit, integration, boundary tests | Reused: IMP-03, IMP-05, IMP-06, IMP-07, IMP-10, IMP-11, IMP-12, IMP-13 | — | Pass | — | — | IMP-13 ran on `db89ac26d3`; IMP-12 on the SR-011 move; earlier ones on code whose later changes are covered by IMP-12/13; their failures are environment-only, as the handoff records |
| AE-R02 | UC-001, AC-001…AC-004 | Lead Radar unit, typecheck, render | Reused: IMP-08, IMP-08b, IMP-09 | — | Pass | — | — | Lead Radar `src` unchanged since `932b5ca` |
| AE-R03 | DS-006 | web guards, specs | Reused: IMP-02 | — | Pass | — | — | WS-02 reruns the whole web suite |
| AE-01 | gate | web typecheck | `cd autobyteus-web && NODE_OPTIONS=--max-old-space-size=6144 node ./scripts/typecheck.mjs` | ENV-1 | Pass | `AE-01-web-typecheck.txt` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | |
| AE-02 | gate | server typecheck with the new test files | `cd autobyteus-server-ts && NODE_OPTIONS=--max-old-space-size=4096 node ./scripts/typecheck.mjs` | ENV-1 | Pass | `AE-02-server-typecheck.txt` | `test-file errors: 871 in 284 files (baseline 871 in 284 files)` / `[typecheck] PASS` | the first run found 4 narrowing errors in the two new files (`possibly 'undefined'`); fixed type-only (`!`, a type guard), so the green runs before stand |
| WS-01 | preserved behavior UC-006…UC-024 | whole server E2E | `env -i PATH=… HOME=<fresh> pnpm test:e2e` | ENV-1 (moving tree, see Notes) | Pass (with WS-01b…e) | `WS-01-server-e2e-excerpt.txt` | `Test Files  8 failed \| 139 passed \| 194 skipped (341)`, then each failure's cause and rerun | 8 files failed, none from this change: 5 hit the mid-run `dist` rebuild (`dist/app.js` missing); 3 are host-only (root and folder modes; no `sqlite3` program; `/.dockerenv` makes a node admit every network). Full log `/root/.autobyteus-e2e/a80/ws/server-e2e-full.log` (1.8 MB, not committed) |
| WS-01b | same | the 5 files that hit the `dist` rebuild | `env -i … pnpm exec vitest --run <5 files>` on `dist` rebuilt at `db89ac26d3` | ENV-1 | Pass | `WS-01-server-e2e-excerpt.txt` (## WS-01b) | `Test Files  5 passed (5)` | |
| WS-01c | same | `remove-built-in-project-task-manager-startup` | the file under `setpriv` without `CAP_DAC_OVERRIDE` | ENV-1 | Pass | same (## WS-01c) | `Tests  4 passed (4)` | |
| WS-01d | same | `node-vocabulary-stored-names-startup`, `node-access-model` | with a Python `sqlite3` shim on `PATH`; with `/.dockerenv` hidden (`NODE_OPTIONS=--require hide-dockerenv.cjs`) | ENV-1 | Pass | same (## WS-01d) | `Tests  3 passed (3)`; `Tests  23 passed (23)`; reproduced as is: `2 failed \| 21 passed` | node-access: `runs-in-container.ts` admits every arrival in a container, by design; no node-access file changed |
| WS-01e | UC-002, UC-006…UC-013, AC-010, AC-013 | `tests/e2e/applications` on `db89ac26d3` | `env -i … pnpm exec vitest --run tests/e2e/applications` | ENV-1 | Pass (AOC fixed and rerun as AOC) | `WS-01e-applications-folder.txt` | `Test Files  1 failed \| 10 passed \| 1 skipped (12)`; the one failure is AOC-01 (test defect) | the application code that moved during WS-01, on the final commit; includes ARC-01…06 (AC-010, AC-013) |
| API-80-01 | UC-001, AC-001, AC-005, QR-002, REQ-001, RU-04 | Lead Radar Delete of a done search on a built node | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… setpriv … npx vitest run tests/e2e/search-deletion.e2e.test.ts --no-watch` | ENV-2 | Pass | `API-80-01-07-search-deletion.txt` | `✓ … API-80-01: a done search goes with its leads, drafts, companies, Tavily rows and its run everywhere; another search stays; deleting again changes nothing` | rows, run folder, Runs list, Agent activity, memory search, lookups, binding, members and the binding's journal events (present before, 0 after), feed revision; repeat delete `{result:null}`; the other search untouched |
| API-80-02 | AC-001 | failed search | same file | ENV-2 | Pass | same | `✓ … API-80-02: a failed search goes with its run` | |
| API-80-03 | AC-001 | stopped search | same file | ENV-2 | Pass | same | `✓ … API-80-03: a stopped search goes with its run` | |
| API-80-05 | AC-002, AC-005, RU-02 | running search, run view open, late reply | same file | ENV-2 | Pass | same | `✓ … API-80-05: a running search with its run view open is stopped, then goes with its run; the view does not show it running; the model's late reply brings nothing back` | |
| API-80-06 | AC-004, RU-01 | the node cannot remove the run's folder; retry | same file under `setpriv` (round 2: `-t API-80-06`) | ENV-2 | Pass (round 2 rerun) | `API-80-06-refusal-and-retry.txt`; round 2: `R2-ARD-01-03-API-80-06-rerun.txt` | `API-80-06 refusal {"status":500,…"Run '…' was removed from history, but filesystem cleanup failed. …"}` | search and rows stay; retry completes. Round 2 (TR-001): the refusal's `detail` must name the held run's ID (not just any error of 20+ characters); loose enough for FU-011 to reword the rest. The platform's message and its in-between state are FU-011 (Low) |
| API-80-07 | AC-007, AC-009 (node side), UC-004, UC-020 | run view stream, commands, `/ws/run-status` | same file | ENV-2 | Pass | same | `✓ … API-80-07: a working search's run shows its real status live, refuses commands, and shows the ended status afterwards` | `RUN_OWNED_BY_APPLICATION` on SEND_MESSAGE |
| API-80-08 | AC-012 (Lead Radar), AC-011 (app built with an older published SDK) | whole Lead Radar real-node suite | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… npx vitest run tests/e2e/lead-radar.e2e.test.ts --no-watch` | ENV-2, ENV-4 (control) | Pass (14 in scope; API-17 out of scope, FU-010) | `API-80-08-api17-head-vs-base.txt` | `Tests  1 failed \| 14 passed (15)`; API-17 alone: head 4 of 5 hung, base 4 of 5 hung | API-17's hang (a search whose first turn ends before Lead Radar subscribes stays `running`) happens at the same rate on the base build: pre-existing, urgent follow-up FU-010 (sent to the Solution Designer) |
| ARD-01 | UC-002 (team), REQ-001, AC-005 | `deleteApplicationTeamRun` on a built node | `env -i … pnpm exec vitest --run tests/e2e/applications/application-run-deletion.e2e.test.ts` (round 2: `-t "ARD-0[123]"`) | ENV-1 | Pass (round 2 rerun) | `ARD-01-04-application-run-deletion.txt`; round 2: `R2-ARD-01-03-API-80-06-rerun.txt` | receipt `ARD-01.after`: `"folders": [], "listedTeam": false, "listedMember": false, "inActivity": false, "inMemory": false`, all four tables 0 | team and member folders, Runs list rows, memory, binding/member/journal/lookup rows; feed revision; second delete no change. Round 2 (TR-004): the second delete's unchanged-revision check now waits 1.5 s first, so a late publish would be seen |
| ARD-02 | AC-006, QR-001 | app B deletes app A's binding, its team run ID and a user run ID | same file | ENV-1 | Pass (round 2 rerun) | same; round 2: `R2-ARD-01-03-API-80-06-rerun.txt` | `✓ ARD-02 a second application cannot delete the first one's binding or the user's run: each call resolves and nothing is deleted (AC-006)` | before/after snapshots equal. Round 2 (TR-004): both apps' revisions are compared after a 1.5 s wait |
| ARD-03 | UC-021, AC-008 (node side), AC-005 | team view socket and `/ws/run-status` of a working app team; delete while working | same file | ENV-1 | Pass (round 2 rerun) | same; round 2: `R2-ARD-01-03-API-80-06-rerun.txt` | round 2: `ARD-03.memberStatusShown: {"memberRunId": "probe_agent_…", "status": "running"}`; receipt `ARD-03.runStatusSnapshot` `"status": "running"`, `ARD-03.teamViewAfterDelete` `"status":"offline"` | team view SEND_MESSAGE refused with `RUN_OWNED_BY_APPLICATION`; member traces unchanged. Round 2 (TR-003): the team-view check waits for the member's own status (its `AGENT_STATUS`, else its `TEAM_EXECUTION_VIEW_SNAPSHOT` `agent_statuses` entry) and expects `running`; round 1 matched the word anywhere, which `background_tasks_running` always satisfies |
| ARD-04 | AC-014, UC-010 | restart with an ATTACHED app team binding and a busy user run | same file | ENV-1 | Pass | same | receipt `ARD-04.applicationEcho` without `[Platform notice — application restarted]`; `ARD-04.userEcho` with it; busy record holds only the user run | run 1 expected the raw secret in the stored tool result; stored traces hold `searched with key=<redacted-secret>` (as `application-configuration.e2e` expects): test fixed, run 2 and 3 green |
| AOC | AC-014 (recorder), AC-015, REQ-011 | outside collaboration on built nodes, incl. a peer node | `env -i … pnpm exec vitest --run tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` | ENV-1 | Pass | `AOC-application-runs-outside-collaboration.txt` | receipt `AOC01`: app member and app agent `TARGET_AGENT_RUN_NOT_ACTIVE` naming their own run IDs; control `"code":"DELIVERED"` | first run failed on the test's own tool-result reading (it read an earlier call's result); fixed; runs 2 and 3: `Tests  4 passed (4)` |
| UI-80-01 | UC-001 (UI), AC-001 (Cancel), AC-002 | Lead Radar page in the studio: Delete | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… AUTOBYTEUS_WEB_DIR=… LEAD_RADAR_E2E_SHOTS=… npx vitest run tests/e2e/lead-radar.ui.e2e.test.ts --no-watch -t UI-80` | ENV-3 | Pass | `UI-80-lead-radar-ui-suite-full.txt`, `UI-80-01-01-after-cancel.png` … `UI-80-01-04-running-deleted.png` | `UI-80-01 delete button states: ["Deleting…\|disabled","Delete\|enabled"]`; screenshot 02: the next search selected | the confirm text, Cancel keeps everything, the running search's question says it is stopped first |
| UI-80-02 | AC-007, AC-009, AC-005, UC-004, UC-020, RU-03 | studio run view of a working search's run; Runs list; run settings; Agent activity re-read | same command | ENV-3 | Pass | `UI-80-lead-radar-ui-suite-full.txt` (## Run 9), `UI-80-02-01-activity-working.png` … `UI-80-02-05-activity-after-delete.png`, `UI-80-02-04b-run-settings-read-only.png` | `UI-80-02 statuses: {"workingStatus":"Agent Status: Running","endedStatus":"Agent Status: Offline","reloadedStatus":"Agent Status: Offline","listedInRuns":1,…"settingsState":"read-only"}` | notice, no message box, no "+", Stop on the run's row while working, settings read-only; the end shows without reopening and after a reload. Run 8 failed on the test's own timing (Stop counted before the Runs list row loaded, host loaded by FS jobs); the check now waits; run 9 green. Run 3 (before the explicit URL wait) once navigated to the application page |
| UI-80-03 | AC-008, UC-021, ASM-001 | studio team view of a working Brief Studio drafting team, from Agent activity | temporary probe `probes/tmp-ui-80-03-brief-studio-team-view.e2e.test.ts` (run from Lead Radar's e2e folder, then removed): `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… AUTOBYTEUS_WEB_DIR=… UI_80_03_SHOTS=… BRIEF_STUDIO_PACKAGE=…/brief-studio/dist/importable-package npx vitest run tests/e2e/tmp-ui-80-03-….e2e.test.ts --no-watch` | ENV-3; control: ENV-4 server with the ENV-3 web | Pass | `UI-80-03-brief-studio-team-view.txt`, `UI-80-03-01-brief-studio-working.png`, `UI-80-03-02-team-view-working.png`, `UI-80-03-03-team-view-after-turn.png`, `UI-80-03-05-team-view-reopened.png`, `UI-80-03-base-02-team-view-working.png` | head `whileWorking: team row dot: bg-blue-500 animate-pulse; focused member (researcher) Agent Status: Running`; base `team row dot: bg-gray-400; … Agent Status: Offline` | head: Running live, then Idle and the reply without reopening, reopened after a reload Idle; notice, no message box, Stop on the team's row. The base server shows the working team Offline (ASM-001 reproduced). Team command refusal is ARD-03's socket check. The probe's runs 1 and 5 failed on the probe's own setup (team override needs `memberProfiles`; tree not expanded) |
| AE-03 | AC-017, UC-022, UC-002 | application-backend integration (standalone server, Brief Studio package, worker `delete`) | `env -i … pnpm -C autobyteus-server-ts test:integration:prepare`, then `pnpm exec vitest run tests/integration/application-backend` | ENV-1 | Pass | `AE-03-application-backend-integration.txt` | `Test Files  15 passed (15)` / `Tests  39 passed (39)` | reran because `e7ebf6a440` changed the publication's projection service construction after IMP-06b |
| AE-04 | AC-017 | Brief Studio `pnpm start` standalone host | `pnpm install --frozen-lockfile --offline`; `HOME=<temp> CODEX_HOME=<temp>/codex-home pnpm -C applications/brief-studio start`; page probe `probes/ae04-page.cjs` creates a brief; stop by the saved process group | ENV-1 | Pass | `AE-04-brief-studio-standalone.txt`, `AE-04-brief-studio-standalone-page.png` | `Standalone application ready: http://127.0.0.1:43124`; probe `"listed":"AE-04 standalone brief Not_started …"` | the start first refused with "Application setup is required … no logged-in account" (Codex default runtime, no login in the temp HOME, as designed); with the Codex login it starts. Only page error: `/favicon.ico` 404. The devkit bin link was missing in the shared install (`autobyteus-app: not found`) until the documented frozen offline install |
| WS-02 | DS-006 | whole web suite | `pnpm -C autobyteus-web test:nuxt --maxWorkers=2` | ENV-1 | Pass (in scope; 2 failures out of scope, FU-013) | `WS-02-web-suite.txt` | `Test Files  2 failed \| 865 passed \| 1 skipped (868)` | `projectRunsStore.spec` fails every run, its import closure unchanged by the ticket; `MobileNewRun.spec` failed once under load, passes alone 2 of 2. The base comparison could not run (Vite refuses the shared install outside the base worktree root). Urgent FU-013 sent |
| WS-03 | UC-004 | conversation order invariant | `env -i … pnpm test:conversation-order` | ENV-1 | Pass | `WS-03-conversation-order.txt` | `[guard:web-boundary] Passed.` / `Tests  76 passed (76)` | |
| FS-01 | build | fresh clone, desktop `build-linux-arm64` job | `python3 /root/.autobyteus-e2e/scripts/gen-arm64-job.py <autobyteus-80> db89ac26d3 /root/.autobyteus-e2e/a80/fs/fs01 fs01-job.sh`, then `bash fs01-job.sh` | ENV-5 | Pass | `FS-01-desktop-arm64-fresh-clone.txt` | `[typecheck] PASS`; `Packaged server startup validation passed`; `FRESH_START_JOB_DONE`; `exit=0` | host-limited and tolerated as on earlier tickets: 27 of 84 native units fail as uid 0 ("Trusted login home required"); the clean-Ubuntu-image check needs Docker |
| FS-02 | AC-011 | fresh clone, application SDK `verify` job | `/root/.autobyteus-e2e/a80/fs/fs02-sdk-verify.sh db89ac26d3` (copy in `probes/`) | ENV-5 | Pass | `FS-02-sdk-verify-fresh-clone.txt` | `Application SDK versions are consistent.`; `[verify-packed] the packed packages at 0.1.2 install, create a starter, pack and validate`; `FS02_DONE fail=0` | the packed contracts carry `delete: (bindingId: string) => Promise<void>`; the publish job and the artifact upload are not run (registry credentials, tag) |
| LIVE-01 | AC-012 (Codex), AC-001 (Codex-backed run) | Lead Radar at its default Codex runtime on a built node: a search, then Delete | temporary probe `probes/tmp-live-codex-delete.ts` (run from Lead Radar's `tests/e2e/live/`, then removed): `AUTOBYTEUS_SERVER_DIR=… LIVE_PACKAGE=dist/importable-package LIVE_OUT=… npx vite-node tests/e2e/live/tmp-live-codex-delete.ts cal.com 900` | ENV-6 | Pass (start and delete); model turn Not Tested | `LIVE-01-codex-search-and-delete.txt` | `"failureMessage": "You’ve hit your usage limit. … try again at Dec 10th, 2026 8:49 AM."`; `after delete … {"listedSearch":false,"runFolders":[],"listedInRuns":false,"inActivity":false,"bindings":0}` | the Codex session reaches the provider, and the provider's refusal reaches Lead Radar as `run_failed` with its message. The model turn (tool calls, leads) did not run: the Codex quota is spent until 2026-12-10 08:49 |
| LIVE-01b | AC-012 (Codex: the app's tools) | what the node sends the real `codex app-server` for the app agent's thread | LIVE-01 with `CODEX_TEE=probes/codex-tee.sh CODEX_TEE_LOG=…` (the wrapper is `CODEX_APP_SERVER_COMMAND`); raw JSON-RPC deleted after its structure was written | ENV-6 | Pass | `LIVE-01-codex-search-and-delete.txt` (## LIVE-01b) | `thread/start config.mcp_servers: ['autobyteus_agent_tools']`; `autobyteus_agent_tools.enabled_tools: ['submit_profile', 'read_web_page', 'search_tavily', 'submit_leads', 'submit_companies', 'submit_drafts', 'report_search_failure', 'search_memory']`; `autobyteus_agent_tools ready` | `turn/start` sent, `usageLimitExceeded`. No integration is connected on this node, so the absent `shell_environment_policy` does not by itself prove that integration variables are withheld from app runs (IMP-05's factory tests do) |
| LIVE-02 | AC-012 (Claude, a real model, a team run) | Brief Studio's team on `claude_agent_sdk`/`haiku` from its page; base control | temporary probe `probes/tmp-live-02-brief-studio-claude.e2e.test.ts`: `RUN_LEAD_RADAR_E2E=1 … LIVE_TEST_VAULT=~/.autobyteus-test/vault npx vitest run tests/e2e/tmp-live-02-….e2e.test.ts --no-watch` (node reads the test vault, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`) | ENV-6 with the test vault; control ENV-4 | Not Tested | `LIVE-02-brief-studio-claude.txt` | `researcher reply: "Invalid API key · Fix external API key"` on head and base | the provider rejects the vault's Anthropic key (FU-014, Low). Lead Radar on Claude could not be tried: the node reads the vault read-only, so Lead Radar's Tavily key could not be stored (409). One `POST /mcp/agent-tools/<token>` 400 at Claude's start, on head and base alike (FU-014) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result (`Proven`/`Not Proven`/`Only The User Can Check`/`Accepted Unverified Risk (DEC-*)`) | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-80-01, API-80-02, API-80-03, UI-80-01 (Cancel, confirm), LIVE-01 (a Codex-backed run), AE-R02 | Proven | — |
| AC-002 | Yes | API-80-05, UI-80-01 (running search: "The search is stopped first.") | Proven | — |
| AC-003 | No | AE-R02 (IMP-08, `tests/search-deletion-service.test.ts`), API-80-01's second delete (the no-binding branch on a node) | Proven | on a real node no search without a run can be made from outside (investigation, Durable Coverage To Remove) |
| AC-004 | Yes | API-80-06 (refusal, search kept, retry completes), AE-R02 (IMP-08: data deletion failing after the run went) | Proven | the platform's partial-failure message and its in-between state are FU-011 (Low) |
| AC-005 | Yes | API-80-01, API-80-05, ARD-01, ARD-03, UI-80-02 (Agent activity loses the row without reopening) | Proven | — |
| AC-006 | Yes | ARD-02, AE-R01 | Proven | — |
| AC-007 | Yes | API-80-07, UI-80-02, AE-R01 (SD-01 unit with the real manager) | Proven | — |
| AC-008 | Yes | UI-80-02 (Runs list working dot for an app agent run), UI-80-03 (Brief Studio team and member statuses, live; base control shows Offline), ARD-03 (team view socket) | Proven | — |
| AC-009 | Yes | UI-80-02 (notice, no message box, no "+", Stop while working, settings read-only), UI-80-03 (team view notice, no message box, Stop), WS-02 | Proven | — |
| AC-010 | Yes | WS-01e (ARC-01…06), AE-R01 | Proven | — |
| AC-011 | Yes | FS-02 (versions consistent, contract versions unchanged, packed 0.1.2 carries `delete`), API-80-08 and API-80-01…07 (Lead Radar built with the published SDK 0.1.1 loads and runs), UI-80-03, AE-03, AE-04 (Brief Studio built with the in-repo 0.1.2, whose only change is a type), the developer guide's new section (read) | Proven | the SDK version bump and its compatibility row are release steps: the implementation handoff keeps the packages at 0.1.2 until the SDK publish (DEC-004 order). For delivery |
| AC-012 | Yes | the criterion's verification intent: AE-R01 (IMP-05 factory tests per runtime, incl. no integration variables for app runs), API-80-08 (Lead Radar on a real node), UI-80-03 (Brief Studio's team on a real node); also WS-01 (IC-01 Codex launch of Brief Studio's team), AE-03 (Brief Studio's tool over Agent Tools MCP), LIVE-01b (the real Codex thread gets exactly the app's tools) | Proven | not run with a real model: a Codex turn (quota until 2026-12-10 08:49) and a Claude turn (the vault's Anthropic key is rejected, FU-014); see residual risks |
| AC-013 | Yes | WS-01e (ARC-01…06), AE-R01 | Proven | — |
| AC-014 | Yes | ARD-04, AOC (busy-run recorder), AE-R01 | Proven | — |
| AC-015 | Yes | AOC (user agent, peer node and app teammate cases), AE-R01 | Proven | — |
| AC-016 | Yes | AE-R01 (IMP-05/06), WS-01 (team-run-follows-definition) | Proven | — |
| AC-017 | Yes | AE-03 (standalone host lifecycle suite), AE-04 (`pnpm start` with Brief Studio) | Proven | — |
| AC-018 | No | AE-R01 (IMP-03 boundary test, mutation-checked) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score (`0-100%`/`N/A`) | Final Score (`0-100%`/`N/A`) | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 96% | every AC above; the built-node and browser cases prove the user-facing criteria directly | AC-011's version row waits for the release by design | — |
| Changed-boundary execution directness | 90% | 96% | ARD, API-80, AOC on built nodes through GraphQL, sockets, files and databases; UI-80 in the studio; LIVE-01b at the Codex wire | — | — |
| Cross-boundary integration realism and mock gap | 85% | 93% | real node, worker, sockets, SQLite, studio web, standalone host; real `codex app-server` (LIVE-01b); base controls | the LLM is scripted in every completed run: the Codex turn met the quota and the Claude turn the rejected vault key; Claude's session for an app agent is proven only by factory tests | LIVE-01 after 2026-12-10 08:49; LIVE-02 after FU-014 |
| Environment, configuration, identity, and fixture fidelity | 88% | 93% | clean temp nodes, real credentials paths, fresh clones (FS-01, FS-02) | container as root: `setpriv`, a `sqlite3` shim and a hidden `/.dockerenv` for host-only cases; studio web served by `nuxt dev`, not the packaged desktop | a non-root host |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | refusal and retry (API-80-06), running delete and late reply (API-80-05), repeated delete, cross-app (ARD-02), restart with ATTACHED (ARD-04), provider refusal path (LIVE-01) | FU-011's in-between state (Low) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | UI-80-01, UI-80-02, UI-80-03 with screenshots and DOM states; base control for the team view; FS-01 builds and starts the packaged desktop server | the renderer change runs in Chromium, not the Electron shell (no shell code changed) | — |
| Durable regression coverage quality and relevance | 90% | 94% | ARD-01…04, AOC, API-80-01…07, UI-80-01/02 added; fixture updated | UI-80-03 and LIVE-01 stay probes; Lead Radar's older UI cases (FU-012) and API-17 (FU-010) are red/flaky before this ticket | FU-010, FU-012 |

- Overall post-repository confidence: 87%
- Overall final confidence: 94.6%
- Calculation method: simple average of the seven categories (final: 96, 96, 93, 93, 95, 95, 94); no category below 90%
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.6%). The gap is live-model evidence, and the surfaces that would close it were tried and are blocked from outside this ticket: LIVE-01 (Codex quota until 2026-12-10 08:49) and LIVE-02 (the vault's Anthropic key is rejected, FU-014). No criterion depends on them: AC-012 is proven by the evidence its verification intent names, so no evidence decision was requested
- Confidence-limiting residual risks: no real model's turn ran on a CLI runtime (Codex quota spent until 2026-12-10 08:49; the vault's Anthropic key rejected, FU-014), so an app agent's tool calls on Codex or Claude rest on the scripted native runs, AE-03's MCP test and LIVE-01b's thread configuration; integration variables withheld from app runs are proven by factory tests only (no integration connected on a test node); host-only workarounds as root.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode (`Browser`/`Live API`/`Project Desktop Validation`/`CLI`/`Lifecycle`/`Worker or Distributed`/`Other`/`None`): `Browser` (studio web against built nodes), `Live API` (built nodes, sockets, a real Codex app server), `Lifecycle` (standalone host start and stop, node restart)
- Confidence gap or residual risk it addresses, and the expected gain: the user's reported screens (run view status, team view, Delete) only exist in the browser against a real node; the Codex runtime is the user's default and was not reached by the scripted suites; gain: user-surface 75% → 95%, realism 85% → 93%
- Browser validation needed, and why or why not: yes; the defect the user reported is what the studio shows, and the Delete flow is Lead Radar's page
- If `Not Required`: —
- If `Blocked`: —

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`. The SDK's behavior on an older AutoByteus is a documented failure (`delete` is not a function), not a fallback
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| autobyteus-80 `autobyteus-server-ts/tests/e2e/applications/application-run-deletion.e2e.test.ts` | Added (round 1); Updated (round 2: TR-003 in ARD-03, TR-004 in ARD-01 and ARD-02) | ARD-01…ARD-04 | — |
| autobyteus-80 `autobyteus-server-ts/tests/e2e/applications/application-runs-outside-collaboration.e2e.test.ts` | Added (from the ticket probe `probes/imp-aoc-…`, with the tool-result reading fixed) | AOC | — |
| autobyteus-80 `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` | Updated (`deleteProbeBinding` query) | ARD-01…ARD-04 | — |
| Lead Radar `tests/e2e/search-deletion.e2e.test.ts` | Added (round 1); Updated (round 2: TR-001 in API-80-06) | API-80-01, 02, 03, 05, 06, 07 | — |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` | Updated (UI-80-01, UI-80-02; `enterApplication` follows the studio since autobyteus-732) | UI-80-01, UI-80-02 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| LLM for Lead Radar's agent and Brief Studio's team | Lead Radar's scripted OpenAI-compatible model, announced as an LM Studio host; slots moved to the native runtime | deterministic turns, holds and late replies; no quota | a model's own choices are not tested; LIVE-01 tried Codex and met the quota |
| Tavily | local stand-in with a synthetic key (`tavily-stub.ts`, redirect preload for the worker only) | no real key assigned; costs credits | Tavily's own API not exercised (not changed by this ticket) |
| AGY and other runtime CLIs in server e2e | the suites' fake CLIs | as the suites define | as the suites define |
| Codex login | the real login linked read-only into throwaway `CODEX_HOME`s | — | used for readiness and LIVE-01 only |
| Anthropic API key | the test vault, read by the LIVE-02 node only (`CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, throwaway `HOME`/`CLAUDE_CONFIG_DIR`) | — | rejected by the provider (FU-014) |
| Root-only host limits | `setpriv` without `CAP_DAC_OVERRIDE`, a Python `sqlite3` shim, `/.dockerenv` hidden by a preload | the container runs as root and lacks the `sqlite3` program | cases rerun under these; reproduced as-is first (WS-01) |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| UI-80-03 probe in Lead Radar `tests/e2e/` | Yes | copied to `probes/`, removed from Lead Radar | Done |
| LIVE-01 probe in Lead Radar `tests/e2e/live/`; `codex-tee.sh` | Yes | copied to `probes/`, removed from Lead Radar; raw JSON-RPC logs deleted (could hold the MCP URL) | Done |
| LIVE-02 probe in Lead Radar `tests/e2e/`; its node logs and copied memory folders (hold the MCP URL path) | Yes | probe copied to `probes/` and removed from Lead Radar; logs and copies deleted after the evidence was written; an evidence file first written to `/` by a shell slip was moved into the ticket | Done |
| `/tmp/lead-radar-e2e-rF0pGR` (left by API-80-08's hung API-17 run, stopped by its timeout) | Yes | removed | Done |
| AE-04 standalone host (pnpm process group), its `applications/brief-studio/.autobyteus/standalone-data`, its temp `HOME` | Yes | stopped by the saved process group; folders removed | Done |
| Nodes, scripted models, Tavily stand-ins, `nuxt dev`, Chromium of each suite | Yes | each suite's own teardown; `ps` shows none left (the `codex app-server` under PID 137 belongs to the user's AutoByteus on port 8000, not touched) | Done |
| Base worktree `/root/.autobyteus-e2e/a80/base` (detached, no branch) | Yes | `git worktree remove --force` | Done |
| Fresh clones `/root/.autobyteus-e2e/a80/fs/fs01`, `fs02` | Yes | removed after the evidence was written | Done |
| Brief Studio and Lead Radar `dist/`, Lead Radar `node_modules` link | No (implementation's local builds) | left untouched, not committed | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): —
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (test-code review)
- Notes: round 2 fixed CRR-006's TR-001, TR-003 and TR-004 in the two test files and reran ARD-01…03 (3 passed) and API-80-06 (passed); server test typecheck 871 errors = baseline, none in the changed file; confidence unchanged at 94.6% (the fixes make the existing proofs of AC-004, AC-006 and AC-008 stricter; the gap to 95% is still the live-model evidence). Follow-ups found while validating, all outside this ticket's change: FU-010 (urgent, Lead Radar's run monitor subscribes after `startAgent` returns; API-17 hangs on head and base alike), FU-011 (Low, the run removal's partial-failure message and state), FU-012 (urgent, Lead Radar's older studio UI cases stale since autobyteus-732), FU-013 (urgent, `projectRunsStore.spec` always fails with an unchanged closure; `MobileNewRun.spec` flaky under load), FU-014 (Low, the test vault's Anthropic key is rejected; an Agent Tools MCP 400 at Claude's start, also on base). For delivery: the SDK version bump and compatibility row (AC-011) and Lead Radar's `^0.1.3` range wait for the SDK publish (DEC-004); `probes/tmp-live-codex-delete.ts` can show a Codex model turn after 2026-12-10 08:49, and `probes/tmp-live-02-brief-studio-claude.e2e.test.ts` a Claude turn once FU-014 is fixed.
