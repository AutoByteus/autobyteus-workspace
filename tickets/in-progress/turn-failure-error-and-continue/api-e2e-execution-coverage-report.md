# API/E2E Execution Coverage Report

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation (`api-e2e-coverage-investigation.md`) is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/turn-failure-error-and-continue/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/turn-failure-error-and-continue/api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `tickets/in-progress/turn-failure-error-and-continue/api-e2e-test-progress.md`
- Round and trigger: round 1, after the Code Reviewer's `Pass` (CRR-002, round 2, Targeted Delta Review, 10/10) on implementation round IR-003
- Prior round reviewed: `N/A` (first API/E2E round of this ticket)
- Base merged since the prior round: `No` (nothing earlier to compare with). `origin/personal` has moved since the base merge (`5fb7eccc55` merged; `origin/personal` is now `a5fd91882b`); this round validates the branch as handed over. The base merge is delivery's, with the rerun plan the project's `reusing-test-results` rules ask for.
- Deviations from the investigation's plan, and why:
  - The durable built-server tests are named `TFC-nn`; the investigation's "Case ID mapping" table maps them to the planned `API-nn` IDs. Four cases were added while authoring: API-13b (`TFC-04b`, a stopped Org's member rows), API-17b (`TFC-08`, the refused switch the reviewer asked for), API-21 (the existing AGY failure-transport suite, run to see whether the ticket made it stale), and the controls `TFC-04c` / `TFC-04g`.
  - Because API-13 and API-13b failed on product behavior (below), every case that must run against the final commit, or that exercises code the fix may change, is `Next Round` instead of run against code that must change: the whole server E2E (API-40), the whole phone probe and the new phone module (API-30..33, API-41), the fresh-start build (API-42), live Claude/Codex (API-44), and the large-Team tail-read measurement (API-48). The phone module `mobile-turn-failure-cases.mjs` was not authored in this round.
  - `TFC-10` could not reach ARCH-REV-009's exact window (see its row); the result is recorded as "agreement observed, window not provably hit".
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/evidence/` (files `API-*`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review` (on a later `Pass`)
- Proportional test-code review decision: `Required` once a round passes (new durable test: `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts`). This round is `Fail`: failure-origin review first.

## Tested Builds And Environments

Each case names the environment it ran in.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `b370c5009d` on branch `codex/turn-failure-error-and-continue` (product source identical to `ab42c4f080`; `git diff --name-only ab42c4f080 HEAD` lists only `tickets/` files). The new test file was uncommitted while it ran; it is committed with this round's evidence. | Linux 6.12 aarch64 container (uid 0), 10 CPUs, Node 22, pnpm through the corepack shim `/tmp/api83-bin/pnpm` | `autobyteus-server-ts/dist/app.js` built from this worktree (API-01), one node per test on its own temp data root and loopback port; scripted Codex app server (`tests/fixtures/codex-usage-limit-app-server.mjs`), scripted LM Studio model (in the test), scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`) | `env -i PATH HOME=<temp> TMPDIR USER` (no `NODE_ENV`); Model Routing off (the default); the user's node on port 8000 and its data were not touched; no real provider |
| ENV-2 | `b370c5009d`, as ENV-1, for API-46 only | as ENV-1 | as ENV-1 plus a live Model Router on Claude Agent SDK (`haiku`) | the Anthropic key came only from the test vault (`AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`, `pnpm test-vault status`: `STATE READY`, `CONFIGURED provider.anthropic.api-key`); no key was read from a file or the environment, printed or stored |

`CMD-TFC` (the command of the built-server cases below), from `autobyteus-server-ts`:

```
env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR=/tmp USER=root RUN_TURN_FAILURE_CONTINUE_E2E=1 \
  TURN_FAILURE_CONTINUE_E2E_EVIDENCE_DIR=<dir> \
  pnpm exec vitest run tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts --no-watch [-t "TFC-04"]
```

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | prerequisite (built server at HEAD) | `dist/app.js` | `env -u NODE_ENV pnpm -C autobyteus-server-ts build` (mtimes of eight `src` files were newer than `dist/app.js`, so it was rebuilt; `pnpm test-vault status` rebuilt it again later from the same source) | ENV-1 | `Pass` | `API-01-server-build.log` | `Built-in agents bootstrap smoke check passed.` and `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.`; no tsc error line | |
| API-02 | all UC; REQ-001..REQ-011 | typechecks, unit, integration, web specs, guards, conversation-order, UL e2e, desktop probe, demo probe, mutation checks, contract tests | `Reused`: IMP-33, IMP-34, IMP-35 / IMP-35b, IMP-36, IMP-38, IMP-39, IMP-40, IMP-41, IMP-42, IMP-43, IMP-44, IMP-45, IMP-22, IMP-31, IMP-09, IMP-11 | per their rows | `Pass` (reused) | per the implementation handoff's Checks Run | per their rows | Each ran on `ab42c4f080`; `git diff --name-only ab42c4f080 HEAD` lists only `tickets/` files, so no file they exercise changed. The known non-ticket failures in IMP-35 (unreadable-package-root, app-config, NAS-08 private network as root, `user-file-routes` ETag flake) and FU-006 (mobile-demo crawl "can't") stand as the implementation recorded them. A fix for API-13 / API-13b changes product code: the affected checks (IMP-35, IMP-36, IMP-40, IMP-41 and whatever the fix touches) are then rerun by the implementer and by the next round. |
| API-10 (`TFC-01`) | UC-001, UC-002, UC-004, UC-005, UC-007, UC-010; AC-002, AC-003, AC-005; REQ-004; QR-003 | Team member, Team running, `/ws/agent-team` + the member's own stream, scripted Codex | `CMD-TFC`, test `TFC-01` (whole file, run 20) | ENV-1 | `Pass` | `API-10-turn-failure-continue-built-server-run20.log`, `…-run20.json` (`TFC-01`) | `✓ TFC-01`; json `TFC-01.failed.error_kind`: `usage_limit`; the failing member's card once; Team status frames `error` / `last_turn_failed: true`; a member that never failed shows no card and no Error; the failed request text is absent from Codex's continue turn | One failure, Error on the Team status frames; Continue `accepted` once; a second client `already_continued`; a bogus turn `not_continuable`; one stored card and one continue row in the member's history. QR-003: an ordinary member's history has no card. |
| API-11 (`TFC-02`) | UC-004, UC-005, UC-007, UC-011; AC-012 (b), AC-013 (Team), AC-002/AC-003 after restart; CR-001; PRB-002 | Team stopped (`terminateAgentTeamRun`) and server restarted; run lists, `/ws/run-status`, Team stream | `CMD-TFC`, test `TFC-02` | ENV-1 | `Pass` | same log / `…-run20.json` (`TFC-02`, `TFC-02-run-status`) | json `TFC-02-run-status.teamRow`: `"status": "offline"`, `"lastTurnFailed": true`, the lead's agent entry true and the helper's false; `TFC-02.listedStopped` lead `lastTurnFailed: true` | After the stop and after a restart the list and the run-status feed keep the lead in Error; Continue on a lead that has not started since the restart restarts it and continues once (`accepted`); the never-failed member `not_continuable`; repeat `already_continued`. |
| API-12 (`TFC-03`) | UC-013, UC-015; AC-012 (b), AC-013 (Team), AC-016 (a-shaped, on the Team member's continue row); REQ-009, REQ-011 | Team stopped + restarted, Switch and continue to AutoByteus (the model the picker's own `fallbackLaunchSuggestion` named) | `CMD-TFC`, test `TFC-03` | ENV-1 | `Pass` | same log / `…-run20.json` (`TFC-03`) | the AutoByteus request's last user message: `[System: runtime hand-over] … \n\nContinue the task where it was left off.`; no Codex turn after the switch; the Team tree's launch for the lead is `autobyteus`; rows: marker (`system.runtime_handover`, no `preface`) then the continue row (`system.failed_turn_continue`) whose `preface` is the hand-over | The hand-over's journal contains the failed input. After a restart the AutoByteus model catalog is only loaded once `availableAgentRuntimes` is read; the test reads the picker first, as the web does (a wire pick before that was `switch_refused` "its runtime does not offer it": a test-authoring error, fixed). Repeat click `already_continued`. |
| API-13 (`TFC-04`, `04d`, `04e`, `04f`) | UC-004, UC-013; AC-012, AC-013 for an Org unit; CR-001; PRB-002 | stopped Org (`terminateAgentOrgRun`), with (`04`, `04e`) and without (`04d`, `04f`) a server restart; Org stream `CONTINUE_TURN` with the member's own stream open; a direct agent unit's Continue (`04`, `04d`) and a Team unit's member Switch and continue (`04e`, `04f`) | `CMD-TFC -t "TFC-04"` (run 21; also whole file, run 20) | ENV-1 | **`Fail`** (all four) | `API-13-stopped-org-focused-run21.log`, `API-13-stopped-org-focused-run21.json`, `API-10-turn-failure-continue-built-server-run20.log` | `TFC-04` / `TFC-04d`: `"outcome":"not_accepted","reason":null` where `accepted` is expected; `TFC-04e` / `TFC-04f`: `"outcome":"switch_refused","reason":"no live run on this node holds the agent"`; each followed by `:: the node's log: :` with nothing after it | **Expected:** the user's Continue on a stopped Org's failed unit restarts the unit and continues (AC-012/AC-013; PRB-002 for the Team and the Org alike). **Observed:** `not_accepted` (Continue; the retry, with the member's own stream open, also) and `switch_refused` (Switch and continue). The node logged no thrown error: the refusal is a returned outcome. **Controls that pass:** `TFC-04c` (running Org: Continue on the direct unit and Switch and continue on a Team unit's member `accepted`), `TFC-02`/`TFC-03` (a stopped Team), `TFC-04g` (a typed message to the stopped Org's units starts them). **Source reading (cause, to be confirmed by failure-origin review):** `agent-org-stream-handler.ts handleContinueTurn` restores the Org container (`this.service.getActive(orgRunId) ?? restoreForInput(orgRunId)`) and goes straight to `continuation.continueTurn`, which asks `LiveAgentRoots.postNotice/switchAgentRuntime` for `roots.placeOf(agentRunId)`; `liveAgentRootOf` documents "An Org container claims no unit agent (its units are roots of their own)", and a stopped Org's units are not live until something starts them. A typed message starts the unit through `run.executeAgentCommandWithExecutionKind(target, post_message)`; the Continue path has no such step, so `placeOf` is null and the answers above follow (`live-agent-roots.ts:33,42`). |
| API-13b (`TFC-04b`) | UC-007; REQ-004 ("live or not live … in every run list, header and Team member row"); AC-002/AC-003 on an Org | a stopped Org's rows as a client builds them: the Org's run tree rows, then `/ws/run-status` for the runs those rows hold (the web's derivation: `AgentOrgRunMemberTree.vue`, `statusRunsOf`), right after the Stop and after a server restart | `CMD-TFC -t "TFC-04"` (run 21; also whole file, run 20) | ENV-1 | **`Fail`** | `API-13-stopped-org-focused-run21.json` (`TFC-04b`), `…log` | json `TFC-04b.snapshots[0]`: `"answer": "not_found"`, `"status": null`, `"lastTurnFailed": false`, `"agents": []`; every `TFC-04b.rows[*]`: `"shownFailed": false` and `"openTarget": {"runKind": "agent_org", …}`; log: `AssertionError: the direct agent's row reads Error, the Org stopped and the server restarted: expected false to be true` | **Expected:** the stopped Org's direct agent row and its mounted Team members read Error (`last_turn_failed` from the member's own file), as for a stopped Team (`TFC-02`). **Observed:** the Org's run-status answer is `not_found` with `agents: []`; every Org tree row holds only the Org's own run, so nothing carries the member flag. **Source reading:** `run-own-agents-reader.ts:82-85` (`agent_org` `partsOf` returns `agents: []`, "its units' agents are their own runs'"), `RunStatusService.startLocal` enumerates `sources.agentsOf(root)`, and `DelegationIndex.agentsOf` is untouched by this ticket; the design's rule that a stopped Org's mounted Team rows come from member flags (SR-008 table) has no carrier for an Org container. A running Org is fine (`TFC-04` setup asserts the Org's own `AGENT_STATUS` frames carry `last_turn_failed: true` for both units). |
| API-13c (`TFC-04c`, control) | UC-004, UC-013 | running Org | `CMD-TFC`, test `TFC-04c` | ENV-1 | `Pass` | `API-13-stopped-org-focused-run21.json` (`TFC-04c`) | `continued … "outcome": "accepted"` for both units | Proves the Org handler, wire shape and the claims work when the unit is live; the defect is the stopped Org's unit. |
| API-13d (`TFC-04g`, control) | UC-004 | stopped Org | `CMD-TFC`, test `TFC-04g` | ENV-1 | `Pass` | same json (`TFC-04g`) | the typed message to each unit of the stopped Org is accepted and runs | Proves the Org restore path itself can start a unit on a message. |
| API-14 (`TFC-05`) | UC-011, UC-012; AC-008; QR-002; REQ-005, REQ-007 | two sockets on one failed standalone run | `CMD-TFC`, test `TFC-05` | ENV-1 | `Pass` | run-20 log / json (`TFC-05`) | `outcomes: ["already_continued", "accepted"]` (the two clients' answers, one each) and two failures in `failures` | One `accepted`, one `already_continued`; one continue turn on Codex; the continue fails again: a second `TURN_FAILED` with a new turn id; the old turn `already_continued`; the new card continues; two cards after a reload. Two sockets are what a desktop and a phone are, on one node. |
| API-15 (`TFC-06`) | UC-011, UC-013; AC-015; QR-002 | two sockets: Continue vs Switch and continue, both orders | `CMD-TFC`, test `TFC-06` (about 95 s) | ENV-1 | `Pass` | same json (`TFC-06`) | `[{"order":"continue-first","winner":"continue","plain":"accepted","switching":"already_continued"},{"order":"switch-first","winner":"switch_and_continue","plain":"already_continued","switching":"accepted"}]` | Exactly one continue turn each time; the run's launch is the winner's. |
| API-16 (`TFC-07`) | UC-010, UC-007; AC-009 | standalone run, typed message after a failure | `CMD-TFC`, test `TFC-07` | ENV-1 | `Pass` | same json (`TFC-07`) | `refused.outcome`: `not_continuable` | The message runs; the list no longer reads Error; Continue on the old turn is refused; the old card stays; no continue turn. |
| API-17 (`TFC-09`) | UC-003, UC-006; AC-006, AC-007, AC-011, AC-017 (native) | native AutoByteus run through a built server, scripted LM Studio model returning HTTP 500: on the first call (A) and after a `read_file` tool call (B) | `CMD-TFC`, test `TFC-09` | ENV-1 | `Pass` | same json (`TFC-09`) | `failures[0].code`: `LLM_PROVIDER_ERROR`, `message`: `500 The upstream model server had an error (E2E)`; the continue request's last user message ends with the continue sentence, the failed input occurs once in the working context, B's tool result sentinel is present | One card each, also after a reload and after a restart (list reads Error); Continue refused the second time. **Observation:** the native continue request's last user message carries the failed input and the continue sentence together (the native finalizer merges them), so the test asserts "ends with the continue sentence, the failed input once" instead of a separate message; this is the same kept-input behavior IMP-31 / IMP-03 proved live, and it satisfies AC-007's "failed input in the working context, not quoted in the notice". |
| API-17b (`TFC-08`) | UC-013; AC-012; CR-005; TR-008, VIS-014 (server side) | refused switch on a built server | `CMD-TFC`, test `TFC-08` | ENV-1 | `Pass` | same json (`TFC-08`) | `refusals[0].outcome`: `switch_refused`, `reason`: `no-such-model:e2e can't run now: its runtime does not offer it`; a second refusal for an unknown runtime | Nothing changed (launch, rows, status still Error); a valid pick then continues once. The refusal text reaches the client (the card's refusal line). The phone form on a real node is `Next Round` (API-31). |
| API-18 (`TFC-12`) | UC-014; AC-014 (server side) | `availableAgentRuntimes`, `fallbackLaunchSuggestion` with every other model blocked or down | `CMD-TFC`, test `TFC-12` | ENV-1 | `Pass` | same json (`TFC-12`) | `reading` lists no usable model besides the failed one's (blocked until the reset); suggestion `null` | Continue stays offered and `accepted`. |
| API-19 (`TFC-10`) | UC-007; ARCH-REV-009's named residual; CRR-002 C-14 | the run's ending (offline) status frame vs the not-live lists, six attempts | `CMD-TFC`, test `TFC-10` | ENV-1 | `Pass` (agreement observed; window **not provably hit**) | same json (`TFC-10`) | each attempt: `"endingFlag": true, "listedFlag": true, "listedStatus": "offline"` (6 of 6) | Each attempt failed a run, started a new turn that held (`HOLD_LIMIT:4000`) and terminated as soon as the status left Error. The terminate waited for the held turn to end, so the status sequence was `initializing, running, error(true), offline(true), offline(true)` and the new turn failed (a second failure was stored): the exact window ("a turn stopped before it wrote any record") was **not** reached through the public API. What is proven: the ending frame's flag equals the list's flag in 6 of 6 runs of the reachable shape. The residual stays as the Architecture Reviewer named it. |
| API-20 (`TFC-11`) | REQ-001, QR-001 | the failure's text on the card, the wire and the stored history | `CMD-TFC`, test `TFC-11` | ENV-1 | `Pass` | same json (`TFC-11`, `TFC-11-frames`) | `card.message` equals the `ERROR` frame's `message`: `401 Incorrect API key provided: sk-proj-TFC11masked****ABCD.` (a synthetic masked fixture string, not a credential); run files hold no raw provider payload | **Observation for the Architecture Reviewer / delivery:** the native backend does not redact the provider's text (`turn-failure-payload.ts` says "redacted where backends redact"); the card shows exactly the text the wire carried before this ticket, as QR-001 asks. Redaction exists in the Claude, AGY and Codex backends. |
| API-21 | QR-001, REQ-001 (AGY failure text through Agent / Team / Org streams) | existing gated suite `tests/e2e/runtime/agy-failure-transport.e2e.test.ts`, scripted AGY CLI | `cd autobyteus-server-ts && env -i PATH="$PATH" HOME=<tmp> TMPDIR=/tmp USER=root RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$PWD/tests/fixtures/agy-failure-cli.mjs pnpm exec vitest run tests/e2e/runtime/agy-failure-transport.e2e.test.ts --no-watch` | ENV-1 | `Fail` — **not this ticket's** (recorded out of scope, `FU-007`) | `API-21-agy-failure-transport.log` | `Tests  14 failed | 10 passed | 1 skipped (25)`; the 14 failures are the Team and Org scope cases: `Error: Timed out waiting for attributed terminal error` | The Agent scope cases, D01, D02 and the restore case pass (10 of 10). The Team and Org cases wait for a member's `ERROR` frame on the **root** stream; autobyteus-688 C-6 (`809acffadb`) removed member conversation frames from Team and Org root streams; the 688 whole-suite runs left this file skipped (gate off), so it went stale unnoticed. This ticket's diff does not touch event forwarding on the root streams (only `CONTINUE_TURN` handling and `last_turn_failed`). **Not run on the base commit** (no base build here): the cause is from the code and its history, to be confirmed by failure-origin review. Added to `follow-ups.md` as `FU-007`, urgent (a red test hides the next regression). |
| API-46 | UC-008; AC-010 (live router) | UL-16: a live Model Router on Claude Agent SDK answers a real switch request | `cd autobyteus-server-ts && env -i PATH="$PATH" HOME=<tmp> TMPDIR=/tmp USER=root RUN_USAGE_LIMIT_SWITCH_E2E=1 RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1 AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault pnpm exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts --no-watch -t UL-16` | ENV-2 | `Pass` | `API-46-ul16-live-router.log`, `API-46-ul16-live-router.json` | `✓ UL-16 live router (W2) …`, `Tests  1 passed | 15 skipped (16)`; json `UL-16.records[0]`: `"chosenBy": "model_router"`, `"outcome": "switched"`, `to` `claude_agent_sdk / sonnet` | The implementation skipped it. |
| API-47 | stale-assertion search | tracked files | `git grep` for the old store names, the old continue sentence and the declarations the ticket removed or renamed (commands in the file) | ENV-1 | `Pass` | `API-47-stale-assertion-search.txt` | groups 1 to 3 print `(no match)`; group 4 lists declarations the ticket edited or moved (they still exist) | No stale test found; none rewritten or removed. |
| API-30 | UC-001, UC-007, UC-013; AC-002, AC-003, AC-012, AC-013 on the phone | production phone bundle against a real node (`MSP-83-1`) | not authored this round | — | `Next Round` | — | — | Waits for the fix: API-13b is a change to what Org rows read, which the phone shows; the module is authored and run against the fixed commit. |
| API-31 | UC-013; TR-008, VIS-014 | phone bundle, refused switch (`MSP-83-2`) | not authored | — | `Next Round` | — | — | As API-30. The server side of the refusal is API-17b (`Pass`). |
| API-32 | UC-011, UC-013; AC-008, AC-015 | phone and desktop window as two clients (`MSP-83-3`) | not authored | — | `Next Round` | — | — | As API-30. The server side is API-14 and API-15 (`Pass`). |
| API-33 | UC-014; AC-014 | phone bundle, empty picker (`MSP-83-4`) | not authored | — | `Next Round` | — | — | As API-30. The server side is API-18 (`Pass`). |
| API-40 | whole server E2E | built server | `env -i … pnpm test:e2e` (TESTING.md: server source changed) | — | `Next Round` | — | — | Waits for the fix: the new file is red on purpose until then, the product code will change, and a 45-minute whole-suite result for code that must change would be thrown away. The whole run excludes nothing once the fix lands; `agy-failure-transport` (gated, off by default) stays out until `FU-007` is done. |
| API-41 | whole phone probe | `pnpm -C autobyteus-web test:e2e:mobile-shell` | — | — | `Next Round` | — | — | Waits for the fix (it runs with the new MSP-83 module). |
| API-42 | fresh-start build | fresh clone of the commit | not run | — | `Next Round` | — | — | The branch changed build inputs (contract packages and `autobyteus-web/generated/graphql.ts`: see the investigation), so the proof runs on the commit the fix produces. macOS, signing and Docker steps of the release jobs: `Not Tested` (no macOS or Docker host). |
| API-44 | AC-006, AC-017 on real runtimes | real Claude, real Codex | not run | — | `Next Round` | — | — | Runs once, on the fixed commit, so its evidence is for the commit that ships; the test vault holds an Anthropic key only (`CONFIGURED provider.anthropic.api-key`; every other provider key is `MISSING`), so a real Codex continue needs a Codex login the vault does not hold. Nothing about it depends on the Org defect. |
| API-48 | large-Team tail read | per-member `last_turn_failed` read on a Team with many members and long traces | not run | — | `Next Round` | — | — | The implementation measured one read (about 0.56 ms); the large-Team measurement runs on the fixed commit because the fix may change the list code. |
| — | a real phone | the user's own device | — | — | `Not Tested` | — | — | no device here; only the user's phone; listed for delivery. |
| — | `test:electron` | Electron shell | — | — | `Not Tested` | — | — | not required by TESTING.md: no `autobyteus-web/electron/` file changed on the branch. |

## Acceptance-Criteria Proof

Each criterion and the cases that prove it; the cases hold the evidence. "Critical" marks the criteria this ticket exists for.

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-14 (server), API-10; IMP-43 TF-D-01 (desktop, reused) | `Proven` | — |
| AC-002 | Yes | API-11, API-17, API-19 (server: after reload and restart); IMP-43 TF-D-02, TF-D-04 (desktop, standalone, reused); API-13b for an Org | `Not Proven` | The phone surface (`MSP-83-1`) is `Next Round`, and API-13b fails for an Org's rows after Stop and restart. |
| AC-003 | Yes | API-10, API-11 (Team member rows and status on the wire and in the lists) | `Not Proven` | The phone's member row and header (`MSP-83-1`) are `Next Round`; a stopped Org's mounted Team members fail (API-13b). |
| AC-004 | Yes | API-12; IMP-43 TF-D-03 (standalone, reused) | `Proven` | — |
| AC-005 | Yes | API-10, API-11, API-14 | `Proven` | — |
| AC-006 | Yes | API-17 (native, with a tool call), API-12 (hand-over journal), API-10 (Codex continue turn carries no replay) | `Proven` (scripted runtimes) | A real Claude or Codex taking the request (`API-44`) is `Next Round`. |
| AC-007 | Yes | API-17 (A) | `Proven` | — |
| AC-008 | Yes | API-14 | `Proven` (two sockets of one node); the two real clients on the phone bundle (`API-32`) are `Next Round` | — |
| AC-009 | Yes | API-16 | `Proven` | — |
| AC-010 | Yes | IMP-38 (a, b; reused), API-46 (live router) | `Proven` | — |
| AC-011 | Yes | API-17, API-20 | `Proven` | — |
| AC-012 | Yes | API-12 (Team member, stopped and restarted), API-15 (the Switch path under a race), IMP-43 TF-D-06 (standalone, reused); **API-13 fails for an Org unit** (`TFC-04e`, `TFC-04f`) | `Not Proven` | — |
| AC-013 | Yes | API-11, API-12 (stopped Team, restart); **API-13 fails for a stopped Org's unit** (`TFC-04`, `04d`, `04e`, `04f`) | `Not Proven` | — |
| AC-014 | No | API-18 (server), IMP-41 (component specs) | `Proven` (the phone text on a real node, `API-33`, is `Next Round`) | — |
| AC-015 | Yes | API-15 | `Proven` (two sockets); real clients `API-32` `Next Round` | — |
| AC-016 | Yes | (a) API-12 (the Team member's continue row carries the hand-over), IMP-43 TF-D-06 (standalone); (c) IMP-38 | `Not Proven` for (b) | (b) "after a Settings switch and a typed message", for a Team or Org member, has unit coverage only: I found no wire entry I could drive for a Settings switch of a Team member; it needs the desktop flow (a desktop-probe case). Left for the next round. |
| AC-017 | Yes | API-17 (native), API-10 / API-12 (Codex, AutoByteus request captures) | `Proven` (scripted runtimes) | real Codex / Claude: `API-44` `Next Round` |
| QR-001 | Yes | API-20 (native text, no raw payload), API-21 (AGY agent scope passes) | `Proven` | — |
| QR-002 | Yes | API-14, API-15 | `Proven` | — |
| QR-003 | Yes | API-10 (an ordinary member: no card, no Error), API-11 (restart read) | `Proven` | — |
| REQ-004 (Error in every run list, header and Team member row, live or not) | Yes | API-10, API-11 (Team), API-13b (**Org: fails**) | `Not Proven` | — |

## Validation Confidence Scorecard (Mandatory)

Broader validation did not run (the round fails on a product defect before it); the final scores repeat the post-repository scores.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 70% | API-10..API-20, API-46, reused IMP checks | AC-012, AC-013, REQ-004 fail for a stopped Org; AC-002 / AC-003 phone parts and AC-016 (b) not proven | the fix; the phone module; a desktop case for AC-016 (b) |
| Changed-boundary execution directness | 85% | 85% | every wire (agent, Team, Org streams, GraphQL lists, run-status) driven by real clients against a built node | the Org Continue path fails; the phone bundle was not driven against a real node | the fix and the phone cases |
| Cross-boundary integration realism and mock gap | 80% | 80% | built nodes, real sockets, real restart; scripted Codex, AGY and LM Studio | no real Codex or Claude took a continue request (`API-44`); scripted runtimes only | `API-44` on the fixed commit |
| Environment, configuration, identity, and fixture fidelity | 80% | 80% | `env -i`, own data roots, per-case nodes, the picker read as the web reads it; UL-16 with the vault key | root user and a container, no real provider outage, no macOS | none feasible here |
| Failure, edge-case, lifecycle, and recovery evidence | 65% | 65% | stop and restart of a Team (pass), races, refusals, native failures | stopped Org units fail; the exact ARCH-REV-009 window was not reached; a typed-message-after-switch path (AC-016 b) not driven | the fix; a way to hit the window |
| User-surface, browser, and desktop-shell confidence | 60% | 60% | IMP-43 desktop probe (standalone, reused), IMP-42 demo probe (demo data), IMP-41 specs | the phone bundle was not run against a real node; no Team or Org member row was seen in a browser | the phone module and the whole phone probe |
| Durable regression coverage quality and relevance | 80% | 80% | new durable `turn-failure-continue-built-server.e2e.test.ts` (18 tests; the five Org tests assert required behavior and are red until the fix) | the phone module is not yet written; `agy-failure-transport` is stale (FU-007) | the phone module; FU-007 |

- Overall post-repository confidence: `74%`
- Overall final confidence: `74%`
- Calculation method: simple average of the seven category scores (70 + 85 + 80 + 80 + 65 + 60 + 80 = 520, divided by 7 = 74.3)
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-002, AC-003, AC-012, AC-013, AC-016 (b), REQ-004)
- Any final applicable category below `90%`: `Yes` — all seven
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the stopped-Org Continue and Switch-and-continue defect (API-13); the stopped-Org rows reading Error (API-13b); the phone bundle and a real device unproven; real Codex and Claude not run; AC-016 (b) unproven on a real stack; ARCH-REV-009's window not provably reached.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser` (the phone bundle and the desktop window on real nodes), `Lifecycle` (stop, restart, restore of Org units), `Live API` (real Claude and Codex), `CLI` (fresh-start build)
- Confidence gap or residual risk it addresses, and the expected gain: the browser surfaces for the Team member and Org rows (`MSP-83-1..4`, API-30..33, API-41); the fresh-start build over the changed contract packages (API-42); the live runtimes (API-44); the large-Team read (API-48). They run on the commit that fixes API-13 / API-13b, because the fix changes what the phone shows and what the server does.
- Browser validation needed, and why or why not: yes. The card, the Error status, the switch form, two clients and the empty picker are renderer behavior the phone bundle includes (TESTING.md). IMP-42 ran the demo build only; IMP-43 ran standalone runs only.
- If `Not Required`: `N/A`
- If `Blocked`: `N/A` (nothing is blocked; the round returns on a product failure)

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: no desktop window was driven this round; the implementation's desktop probe (IMP-43, standalone run) is reused.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: IMP-43, IMP-41 (reused). Shell-specific: none changed (no `autobyteus-web/electron/` file on the branch).
- Effect on any already-running desktop application: `None` (own nodes, own ports and data roots; the user's node on port 8000 was not touched)
- Behavior not directly proven and its confidence consequence: a Team or Org member row in a browser (counted in the user-surface score above).

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Directly Usable — No Migration` (additive `turn_failure` record in the run's raw traces; optional `preface` on rows)
- Representative existing data used: an ordinary member's history (API-10: no card, no Error); runs whose traces end at a failure, read back after a restart (API-11, API-17, `TFC-04b`'s setup); an ordinary run stored by the base build is the same shape and is covered by the readers' unit tests (IMP-35)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome (completion and recovery only when `Migration Required`): API-10, API-11, API-17
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none beyond the shapes above

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change (`Added`/`Updated`/`Removed`) | Case IDs | For A Removal: Obsolete Assertion, Upstream Evidence, And Replacement Or No-Replacement Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` (gate `RUN_TURN_FAILURE_CONTINUE_E2E=1`; optional `TURN_FAILURE_CONTINUE_E2E_EVIDENCE_DIR`) | Added | API-10..API-20 (`TFC-01`..`TFC-12`, `TFC-04b..g`) | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` this round (`Fail`); the path is attached to the failure message so the reviewer can read the failing assertions.
- Diff or repository evidence supplied for removed paths: `None` removed.
- Known state: five of its 18 tests (`TFC-04`, `04b`, `04d`, `04e`, `04f`) fail on the current product code and assert required behavior (AC-012, AC-013, REQ-004); they are expected to turn green with the fix, not to be edited.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Codex app server | `tests/fixtures/codex-usage-limit-app-server.mjs` with a state file `{"mode":"ok"|"limit"}`; a limit failure and its reset | spending real quota is not allowed (DEC-009); a real usage limit cannot be induced safely | the real Codex text may differ (ASM-001); a real runtime taking the continue request is `API-44` |
| LM Studio / native AutoByteus model | in-process scripted HTTP server of the test (HTTP 500 on tagged requests, tool calls) | no real provider is needed to prove the platform's handling | the native provider's own error shapes |
| Antigravity CLI | `tests/fixtures/agy-failure-cli.mjs` (API-21) | the real AGY CLI is not installed here | as above |
| Claude Agent SDK Model Router | real (API-46) | — | uses the test vault's Anthropic key only |

## Temporary Methods And Cleanup

| Item | Owned By This Run (`Yes`/`No`) | Cleanup Action | Result |
| --- | --- | --- | --- |
| built nodes (`dist/app.js`), scripted Codex / LM Studio, vitest workers | Yes | the harness stops each node (SIGTERM, SIGKILL after 20 s) and the `afterAll` closes the scripted model | no leftover process of this run (checked with `ps` after each run) |
| temp data roots, `HOME` directories | Yes | removed by the harness; `/tmp/turn-failure-e2e-*` and `/tmp/agy-runtime-error-e2e-*` checked | none left |
| `/tmp/api83/` (build and run logs, per-run JSON, the pnpm shim `/tmp/api83-bin`) | Yes | kept until the ticket's evidence is committed; removed after the commit | evidence copied into `evidence/` with headers |
| the user's node (port 8000, `/home/autobyteus/server-packages/...`) | No | not touched | untouched |

## Preliminary Classification (On `Fail`)

- **API-13 (`TFC-04`, `04d`, `04e`, `04f`)**: `Local Fix`, implementation engineer. The Org stream's Continue path (`agent-org-stream-handler.ts handleContinueTurn`) restores the Org container but never starts the failed unit, so `LiveAgentRoots` finds no live root for it. The approved design already says Continue starts a stopped run's member (AC-012/AC-013; the Team path does). The fix is the missing step in the implementation (start the unit as a typed message to it does, then continue), within the approved design. If the failure-origin review finds that the design's root model (an Org container claims no unit agent) left this step without an owner, it is a `Design Impact`.
- **API-13b (`TFC-04b`)**: `Design Impact`, Solution Designer first. The design's rule for a stopped Org's member rows (SR-008: "a stopped Team still has its members' answers from `agentsOf`"; the Org's mounted rows by member flags) assumes an enumeration an Org container does not give (`run-own-agents-reader.ts:82-85`, `agents: []`; `DelegationIndex.agentsOf` untouched), and the web holds only the Org's own run for every Org row. A carrier for the member flags (the Org's own run-status answer listing its units, or the units as their own held runs) has to be designed, then implemented on both sides.
- **API-21**: pre-existing, not this ticket's (`FU-007`); not a failure of the ticket.

This is my evidence-based recommendation. The failure-origin review confirms the origin and the final owner before rework begins.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `Not Proven`: AC-002 (phone surface; an Org's rows), AC-003 (phone; an Org's mounted rows), AC-012 and AC-013 (a stopped Org's unit), AC-016 (b) (typed message after a Settings switch, on a real stack), REQ-004 (a stopped Org's rows). Only the user can check: a real phone. `Next Round` cases: API-30..33, API-40, API-41, API-42, API-44, API-48.
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): API-13 `Local Fix` (implementation engineer); API-13b `Design Impact` (Solution Designer); both for failure-origin review by the Code Reviewer.
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/code_reviewer` (failure-origin review). An urgent follow-up row (`FU-007`) is sent to `/solution_designer` first.
- Notes: the five failing tests are in `turn-failure-continue-built-server.e2e.test.ts`; the controls (`TFC-04c`, `TFC-04g`, `TFC-02`, `TFC-03`) show that the wire, the claims and the Org restore work and that the defects are the two named above. The previous API/E2E run's journal covered another ticket (autobyteus-88) and was only partly read; nothing from it is used as evidence here.
