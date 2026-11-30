# API/E2E Execution Coverage Report — autobyteus-18 (`peer-runtime-switch`)

## Round

- Coverage investigation (the plan; it lists the upstream documents): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1; implementation handoff IR-001 (SR-001), direct Small + Low route
- Prior round reviewed: none
- Deviations from the investigation's plan, and why: API-04 gained a fourth hop (alpha's message by run ID switches the run back to native), because the scripted AGY CLI does not record its input on a tool-call turn, so the hand-over notice on the peer-inbound path is read from the LM Studio stand-in's request instead. API-05 … API-08 added during execution (negative control, both typechecks, unit folders), see the investigation's Planned Cases.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/evidence/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | Source at `98cdf9395f` (code `1b82e85896`) plus the new test file (committed with this report) | Linux (Ubuntu), x86_64 | Node v22.23.2, pnpm 10.28.2 (corepack); `autobyteus-server-ts/dist` built from this source (API-00, again after API-05) | Two built servers `alpha` and `beta` spawned by the test, each with its own temp data root, SQLite DB, HOME and port on 127.0.0.1; `env -i` clean environment, temp HOME; remote collaboration on and paired by invite; scripted AGY CLI `linked_skills`; beta's native runtime on a test-owned LM Studio stand-in (32k and 8k models) |
| ENV-2 | Same source except `standalone-agent-run-eligibility.ts` at base `393eb49593` (temporary, restored) | Same | Same, dist built from that temporary source | Same as ENV-1 |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-00 | — | Server build | `pnpm -C autobyteus-server-ts build` | ENV-1 | Pass | `API-00-server-build.log` | `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` | Prerequisite of API-03/04 |
| API-01 | AC-001, AC-002, AC-005, AC-006 | Server unit (six focused files) | Reused IMP-01 | — | Pass | (IMP-01 row) | (IMP-01 row) | Ran on `1b82e85896`; `git diff --name-only 1b82e85896 98cdf9395f` touches ticket files only; also covered again by API-08 |
| API-02 | — | Server typecheck | Reused IMP-02 | — | Pass | (IMP-02 row) | (IMP-02 row) | Superseded by API-06, which includes the new test file |
| API-03 | AC-001, AC-002, AC-003; REQ-001, REQ-002, REQ-003 | Two built nodes: GraphQL Settings on beta; alpha agent's real `delegate_task` and `send_message_to` with `node`; remote inbound restore → activation → back-link reply | PRS-01 in `autobyteus-server-ts/tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts`; command in the log header (`env -i … RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=… pnpm -C autobyteus-server-ts exec vitest run <file> --no-watch --reporter=verbose`) | ENV-1 | Pass | `API-03-04-two-node-e2e/vitest.log`, `API-03-04-two-node-e2e/PRS-01.json`, `alpha-server.log`, `beta-server.log` | vitest: `✓ … PRS-01 (AC-001, AC-002, AC-003)` and `Tests  2 passed (2)`. PRS-01.json: `options.unavailableReason: null` with `prs-native-8k:…` in `replacements`; `smallerSave.message` "Model saved. Your next message starts a fresh session on the new model, which continues from the work journal."; `agySave` `{"success": true, "outcome": "UPDATED", "message": "Agent runtime and model saved. The agent runtime changes when you send your next message."}`; `undone.pending: false`; `sent.code: "DELIVERED"`; `atAlpha` starts `You received a message from the agent with sender run id "worker_…" on node "beta".`; `launched` one AGY launch with `--new-project` in `…/agents/<run>/agy-project`; `segments[0].runtime_kind: "autobyteus"`; `marker.content` "Agent runtime changed from AutoByteus (…) to Antigravity CLI (…)."; `metadataAfter.delegatedFrom` equal to the original | Run 1 failed on two test defects (beta's `.env` rewritten on restart, wiping the Remote Collaboration setting; a notice assertion on the AGY stored user record, which does not hold the runtime input). Both fixed in the test; the product was not changed. Run 2 is the result |
| API-04 | AC-004; REQ-002, REQ-003; TESTING.md Rule 10 | Same two nodes; composer on beta; beta restart between Save and message; four hops native → AGY → native → AGY → native | PRS-02 in the same file, same command | ENV-1 | Pass | `API-03-04-two-node-e2e/vitest.log`, `API-03-04-two-node-e2e/PRS-02.json` | vitest: `✓ … PRS-02 (AC-004, REQ-003, Rule 10)`. PRS-02.json: `segments[].runtime_kind` = `autobyteus, antigravity_cli, autobyteus, antigravity_cli`; `userInputNoticeAt: 5167` < `userTextAt: 6324` (beta user's message after the restart); `alphaInputNoticeAt: 5167` < `alphaHeaderAt: 6482` (alpha's message makes the fourth switch); `answered.code: "DELIVERED"` to alpha; `atBeta` `You received a message from the agent with sender run id "delegator_…" on node "alpha".`; `markers` has 4 entries; `metadataFourth.delegatedFrom` unchanged | The pending switch survives beta's restart (asserted) |
| API-05 | AC-002 (and AC-001) discrimination | Same E2E against the old rule | Temporary: `git show 393eb49593:autobyteus-server-ts/src/agent-execution/services/standalone-agent-run-eligibility.ts > <file>`, build, `… vitest run <file> --no-watch --reporter=verbose -t PRS-01`; then `git checkout -- <file>` and rebuild | ENV-2 | Pass (expected failure observed) | `API-05-negative-control/vitest.log`, `API-05-negative-control/base-rule-build.log`, `API-05-restore-build.log` | `+   "unavailableReason": "The current model's context capacity could not be verified. Its settings can still be edited.",` and `Tests  1 failed | 1 skipped (2)` | Proves the new E2E fails when the peer clause is back. `git status` after restore: no source change |
| API-06 | — | Server typecheck (incl. new test file) | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `API-06-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)` and `[typecheck] PASS` | The new file adds no error |
| API-07 | — | Web typecheck | `pnpm -C autobyteus-web exec nuxt prepare`, then `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `API-07-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` and `[typecheck] PASS` | TESTING.md "Both typechecks" |
| API-08 | AC-001, AC-002, AC-005, AC-006 (regression) | Server unit folders | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution tests/unit/agent-team-execution tests/unit/run-history tests/unit/llm-management --no-watch` | ENV-1 | Pass | `API-08-unit-folders.log` | `Test Files  299 passed | 4 skipped (303)` and `Tests  2660 passed | 7 skipped (2667)` | Skips are gated files |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-03 (GraphQL Save on a real peer-delegated run: `UPDATED`, approved text, pending switch, `delegatedFrom` kept, undo cancels), API-04 (three more Saves), API-01/API-08 (unit), API-05 (fails on the old rule) | Proven | — |
| AC-002 | Yes | API-03 (`agentRunModelOptions` offers the 8k model with `unavailableReason: null`; the 8k Save hands over), API-05 (old rule: `unavailableReason` "…could not be verified…"), API-01/API-08 | Proven | — |
| AC-003 | Yes | API-03 (alpha's agent messages by run ID → switch made on that message, new AGY session, archived native segment, marker first, earlier conversation live and after reload, reply reaches alpha from node beta), API-04 fourth hop (notice before alpha's message in the new runtime's input) | Proven (two-node E2E). The real-node check with `computer_use_operator_8845e931…` is delivery's after merge (DEC-003) | — |
| AC-004 | Yes | API-04 (beta's user's message after a beta restart switches back to native with the notice before the text; a later user-triggered switch to AGY answers alpha) | Proven | — |
| AC-005 | Yes | API-01, API-08 (unit, the AC's verification intent) | Proven | — |
| AC-006 | Yes | API-01, API-08 (unit, the AC's verification intent) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | API-01, API-03, API-04, API-08 | AC-005/AC-006 proven at unit level only (their stated intent); real peer run check is delivery's (DEC-003) | DEC-003 real-node check |
| Changed-boundary execution directness | 95% | 95% | API-03 hits the changed predicate through real GraphQL on a real peer-started run; API-05 shows it discriminates | AC-006 refusal text not read through GraphQL | An application-owned run's Save through GraphQL |
| Cross-boundary integration realism and mock gap | 95% | 95% | API-03/04: two built servers, invite pairing, signed peer requests, real agent tools, real activation and back-link | Runtimes are scripted (AGY CLI, LM Studio stand-in) | Real-provider run (not needed for this change) |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | ENV-1: built `dist`, clean env, Node 22, own data roots | Not the desktop app; not the user's real peer node | DEC-003 |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | Undo, capacity hand-over, restart between Save and message, four hops, pending switch survives restart, API-05 | AC-006 refused path only at unit | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | Requirements: UI applicable `No`; the web already offers runtimes for every Agent run; GraphQL is the surface Settings uses | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | New gated two-node E2E file + IR-001 unit tests; API-05 proves it catches the regression | The E2E runs only with `RUN_AGY_FAILURE_E2E=1` (like its sibling suites) | — |

- Overall post-repository confidence: 95% (the two-node E2E is part of the planned repository coverage; it ran before scoring)
- Overall final confidence: 95%
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: scripted runtimes; real peer-delegated run check owned by delivery (DEC-003, RSK-002); peer-started Team member switch unit-only (RSK-001, accepted in design).

## Broader Validation Decision (Mandatory)

- Decision: `Not Required` (beyond the two built-node E2E already run)
- Execution mode: `Worker or Distributed` (two built server processes), done as API-03/API-04
- Confidence gap or residual risk it addresses, and the expected gain: the cross-node path after the rule (inbound restore, activation, back-link) was the only unexecuted boundary; API-03/04 executed it.
- Browser validation needed, and why or why not: No. The change is a server rule and a server string; the web already offers the runtime for these runs (`ExistingRunSettings.vue:82`) and reads the same GraphQL Save and model options that API-03 drives. No renderer or desktop-shell code changed.
- If `Not Required`: the cases that already exercise the real changed boundary: API-03, API-04 (real GraphQL on real peer-started runs between two real nodes), API-05.
- The real-node check on this node's app with the real peer (requirements DEC-003) remains delivery's, after merge.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: runs written by the built servers in the test (released metadata shape)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-03/04 read `run_metadata.json` after every Save and activation: `pendingRuntimeSwitch` written and cleared, `delegatedFrom` unchanged
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts` (PRS-01, PRS-02) | Added | API-03, API-04, API-05 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route)
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity CLI | Scripted CLI `tests/fixtures/agy-failure-cli.mjs` (`linked_skills`) | No provider calls (TESTING.md: runtimes without a model) | Proves the transport and switch path, not paid inference |
| LM Studio (beta's native runtime) | Test-owned HTTP stand-in (model list, streamed completions, records requests) | Same | Same |
| The user's real peer node | Two test-owned built nodes paired by invite | TESTING.md Rule 2; DEC-003 assigns the real check to delivery | Covered by DEC-003 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Two server processes, their AGY children, LM stand-in, temp root `/tmp/peer-runtime-switch-e2e-*` | Yes | The test's `afterAll` (SIGTERM, SIGKILL after 15 s; temp root removed) | `ls /tmp/peer-runtime-switch-e2e-*`: none left; no test server process left |
| Temporary base-rule source for API-05 | Yes | `git checkout -- <file>`, dist rebuilt | `git status`: no source change; `API-05-restore-build.log` |
| `autobyteus-web/.nuxt` from `nuxt prepare` | Yes | Untracked build output, left (needed by web typecheck) | Not tracked |
| `autobyteus-server-ts/dist`, SDK `dist/` folders | Yes | Untracked build output, left | Not tracked |
| User's AutoByteus app and the node containers on this host | No | Not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`. AC-003's real-node check with the real peer-delegated run is delivery's after merge (requirements DEC-003).
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules`: see the handoff message (delivery on a pass of the direct route)
- Notes: test-review decision `Not Required — direct low-risk route`.
