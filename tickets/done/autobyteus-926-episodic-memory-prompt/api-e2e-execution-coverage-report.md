# API/E2E Execution Coverage Report — autobyteus-926

## Round
Initial IR-001, API-REV-001. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md. No merge or prior round. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-926-episodic-memory-prompt/tickets/in-progress/autobyteus-926-episodic-memory-prompt/evidence

## Routing Classification
Medium / Low; direct to Delivery on pass; proportional review Not Required — direct low-risk route.

## Tested Builds And Environments

Darwin arm64 Node 22.23.1 pnpm 10.28.2, root of assigned worktree. V = serial Vitest under clean env (PATH, resolved temporary HOME, TMPDIR). AGY = V with RUN_AGY_FAILURE_E2E=1 and ANTIGRAVITY_CLI_COMMAND pointing at tests/fixtures/agy-failure-cli.mjs. Exact commands and HEAD in evidence headers.

## Cases

| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-01 | both / all | Unit + gates | IMP-01–12 per Checks Run | IR-001 | Pass | see implementation handoff | 361 tests in 26 files, approved wording and diagnostics | e7b3b1df72 → b816bcf229 ticket only; final IMP-09 verified script. Cycle decisions unchanged. |
| API-03 | both / 001–003 | Scout first and later launches | as in API-03.txt header | AGY | Pass | API-03.txt | exit 0 and totals | SM-04,05: see API-03-capture.txt |
| API-04 | both / 003 | Collaboration wording | as in API-04.txt header | AGY | Pass | API-04.txt | exit 0 and totals |  |
| API-10 | both / 003 | configured-skill-on-demand-loading | as in API-10-skills.txt header | V | Pass | API-10-skills.txt | exit 0 and totals |  |
| API-07 | both / gates | Repository scripts | as in API-07-node.txt header | Node | Pass | API-07-node.txt | exit 0 and totals |  |
| API-14 | both / gates | Catalog and hygiene | as in API-14-gates.txt header | host | Pass | API-14-gates.txt | exit 0 and totals |  |
| API-10 | both / 003 | grok-build-runtime-replay | as in API-10-grok.txt header | V | Pass | API-10-grok.txt | exit 0 and totals |  |
| API-10 | both / 003 | runtime-accounts-graphql | API-10-accounts.txt header | V | Pass | API-10-accounts.txt | 8 passed | incl. Codex instruction capture |
| API-08 | both / 003 | agent-package-definitions-live-refresh | as in API-08-package.txt header | AGY | Pass | API-08-package.txt | exit 0 and totals |  |
| API-08 | both / 003 | daily-assistant-collaborator | as in API-08-assistant.txt header | AGY | Pass | API-08-assistant.txt | exit 0 and totals |  |
| API-08 | both / 003 | project-run-history | as in API-08-project.txt header | AGY | Pass | API-08-project.txt | exit 0 and totals |  |
| API-08 | both / 003 | search-memory-member-runs | as in API-08-memory.txt header | AGY | Pass | API-08-memory.txt | exit 0 and totals |  |
| API-12 | both / 003 | Test vault live subset | designated 29780 + launch target preflight | host | Not Tested | API-12-vault.txt | status 1 | Designated test node offline and pinned worktree gone. Cannot run new server against shared key store. |
| API-02 | both / all | Server build and integrations preparation | as in API-02.txt header | host | Pass | API-02.txt | exit 0 and totals | DEC-006; see also API-02-load.txt |
| API-05 | both / all | Server typecheck | as in API-05-server.txt header | host | Pass | API-05-server.txt | exit 0 and totals |  |
| API-11 | both / 004 | Build released fixture | as in API-11-base.txt header | host | Pass | API-11-base.txt | exit 0 and totals |  |
| API-11 | both / 003,004 | application-memory-folders-startup | as in API-11-startup.txt header | V | Pass | API-11-startup.txt | exit 0 and totals |  |
| API-11 | both / 003,004 | application-memory-folders-two-nodes | as in API-11-pair.txt header | V | Pass | API-11-pair.txt | exit 0 and totals |  |
| API-07 | both / gates | Core isolation | as in API-07-core.txt header | V | Pass | API-07-core.txt | exit 0 and totals |  |
| API-07 | both / gates | Server cross-cutting | as in API-07-server.txt header | V | Pass | API-07-server.txt | exit 0 and totals | Remainder after IMP-11/12 |
| API-07 | both / gates | Web cross-cutting | as in API-07-web.txt header | V | Pass | API-07-web.txt | exit 0 and totals |  |
| API-07 | both / gates | Native input history | as in API-07-input.txt header | V | Pass | API-07-input.txt | exit 0 and totals |  |
| API-07 | both / gates | Conversation order | as in API-07-order.txt header | V | Pass | API-07-order.txt | exit 0 and totals |  |
| API-09 | both / 003 | delegator-view-follows-child | as in API-09-delegator.txt header | AGY | Pass | API-09-delegator.txt | exit 0 and totals |  |
| API-09 | both / 003 | team-tab-subtree-messages | as in API-09-team.txt header | AGY | Pass | API-09-team.txt | exit 0 and totals |  |
| API-09 | both / 003 | own-stream-turns-read-once | as in API-09-stream.txt header | AGY | Pass | API-09-stream.txt | exit 0 and totals |  |
| API-09 | both / 003 | background-step-stop-own-view | as in API-09-step.txt header | AGY | Pass | API-09-step.txt | exit 0 and totals |  |
| API-09 | both / 003 | history-list-read-timing | as in API-09-history.txt header | AGY | Pass | API-09-history.txt | exit 0 and totals |  |
| API-12 | UC-002 / 003 | Claude interrupt and CLI without credentials | recorded commands | V | Pass | API-12-interrupt.txt, API-12-out.txt | 8 WS and 2 signed out | Selected cases only. One paid interrupt and two signed-in cases not run per DEC-007, nor paid background/monitor/streaming/self-started variants of the shared explicit-null helper. |
| API-05 | both / all | Web typecheck (larger V8 nursery) | as in API-05-retry.txt header | host | Pass | API-05-retry.txt | exit 0 and totals | First run SIGABRT; see API-05-web.txt. Same 4096 MiB old-space cap and unchanged baseline. |
| API-06 | both / 003,004 | Prompt integrations | as in API-06.txt header | V | Pass | API-06.txt | exit 0 and totals |  |
| API-10 | both / 003 | application-import-codex-launch | as in API-10-brief.txt header | V | Pass | API-10-brief.txt | exit 0 and totals |  |
| API-15 | both / 001,003,004 | Real DeepSeek application catalog | as in API-15-dsh.txt header | CLI | Pass | API-15-dsh.txt | exit 0 and totals | API-15-receipts.txt |
| API-13 | both / 003 | Projects prompt readers PLN-01–03 | as in API-13.txt header | Chrome | Pass | API-13.txt | PLN-01,02,03: Pass |  |
| API-15 | both / 001,003,004 | Grok isolated timeout rerun | as in API-15-grok.txt header | CLI | Pass | API-15-grok.txt | exit 0 and totals | API-15-receipts.txt |
| API-15 | UC-001 / 001,003,004 | Initial probe expectation | API-15-programs.txt | CLI | Not Tested | API-15-programs.txt | exit 130: stopped after first reply | Initial probe looked for the unshortened name. Fixed probe only (IC-03). |
| API-15 | UC-001 / 001,003,004 | Claude, Codex, AGY, native on built Studio | API-15-corrected.txt | CLI | Pass | API-15-corrected.txt | 4 passed | Grok failed at get_daemon_info, 15s timeout before first launch; isolated rerun above per DEC-006. |
| API-15 | UC-001 / 001,003,004 | Later task across all six runtime paths | Generate probes, launch twice, check instructions, open catalog by MCP, await assistant | CLI | Pass | API-15-prepare.py.txt, API-15-receipts.txt | 6 each exact, once, toolReturned true; OPENED-CATALOG and REPLY markers | Local scripted inference. |
| API-12 | both / 003 | Codex availability | API-12-codex.txt | Codex | Not Tested | API-12-codex.txt | require is not defined | Recorder first started under an ES module package. Moved scratch location. |
| API-12 | both / 003 | Live memory, first working recorder | API-12-live.txt | Codex | Fail | API-12-live.txt, API-12-diagnosis.txt | 2 failed, 3 passed; approved; turn/completed; two later thread/start excerpts | Baseline test-client failures, fixed separately in 15c3351fef. No failing assertion on episodic instructions. |
| API-12 | both / 003 | Signed-in Codex and restore | API-12-final.txt | Codex | Pass | API-12-final.txt | 5 passed, 1 skipped (Claude only) | DEC-007. Scratch L outside ESM tree. |
| API-05 | both / all | Server typecheck after live test baseline | as in API-05-confirm.txt header | host | Pass | API-05-confirm.txt | exit 0 and totals |  |
| API-14 | both / gates | Test catalog after baseline | as in API-14-catalog.txt header | host | Pass | API-14-catalog.txt | exit 0 and totals |  |
| API-14 | both / gates | Ticket module cycles | as in API-14-cycles.txt header | host | Pass | API-14-cycles.txt | no new reciprocal folder pair |  |
| API-05 | gates | Heap diagnosis | Inspect V8 heap limits and effective tsconfig | host | Pass | API-05-heap.txt | 4144 vs 4864 MiB | See FU-001 |
| API-14 | gates | Diff and committed evidence | git diff --check 9ed7d842ee...HEAD; scripts/check_secrets.sh | host | See handoff | Handoff receipt after commit | exit statuses | Final commit must exist first. |

## Acceptance-Criteria Proof

The four contract checks are critical. API-01 reuses the named implementation cases. Evidence paths in Cases are relative to the ticket evidence folder; IMP-03-prompt.txt and IMP-04-backends.txt identify the test selections and totals.

| AC | Critical | Cases | Result | Observation |
|---|---|---|---|---|
| AC-001 | Yes | API-01 (IMP-03), 03, 13, 15 | Proven | Exact heading and text once; before Semantic, not part of collaboration. See SM capture and all six request receipts. |
| AC-002 | Yes | API-01 (IMP-03,04), 03, 04 | Proven | Byte equality without a catalog, first launch capsule goes straight from Project to Semantic. |
| AC-003 | Yes | API-01 (IMP-04), 03, 06, 08–10, 12, 15 | Proven | All five composing backends (ACP serves two programs). Scout on B after A, Team and delegation, signed-in Codex thread/start; the real later requests in API-15 contain the section, the configured tool opened that exact catalog, prior run ID and journal reference came back and a reply was recorded. |
| AC-003: provider reaction only | No | API-12, 15 | Accepted Unverified Risk (DEC-007) | Test node offline and pinned launcher missing. No shared-data start or user Claude login. No proof how a real Anthropic model reacts on Claude or native AutoByteus. Prompt delivery and readability are proven separately; model choice to consult memory is not required. |
| AC-004 | Yes | API-01 (IMP-03–05), 06, 10, 11, 15 | Proven | Application home, not node: configuration-probe/memory/episodic with independently shortened Probe Solo ID. Real catalog and reader receipts, alongside missing/wrong-home and upgrade isolation tests. |

## Validation Confidence Scorecard

| Category | Repository | Final | Support | Residual risk / further evidence |
|---|---:|---:|---|---|
| Requirements and ACs | 90% | 100% | API-01,03,12,15 | Exact contract directly observed; separate accepted inference question excluded. |
| Changed-boundary directness | 90% | 100% | API-01,03,06,15 | Real request after runtime processing on all six paths, not just stored instructions. |
| Cross-boundary realism | 75% | 95% | API-03,11–13,15 | Scripted models choose the read deterministically. Paid providers could vary their actions. |
| Environment and identity | 90% | 95% | API-02,10–13,15 | Real binaries, isolated homes and one signed-in model on this Mac, not every platform or CLI version. |
| Failure, edges, lifecycle | 95% | 95% | API-01,03,06,09,11,12 | Missing path, wrong home, repeat, restore, upgrades; no promise of automatic refresh of already retained prompts. |
| UI / shell | N/A | N/A | API-13 incidental | No UI or shell change. |
| Durable coverage relevance | 95% | 95% | API-01,03,04 | Stable regression through actual composition and launch; installed-program probes kept as reproducible evidence, not CI prerequisites. |

Unweighted applicable mean: **89.2% → 96.7%**. All critical behavior directly proven, no applicable category below 90%, 95% target met. No user-only check.

## Broader Validation Decision

**Required** after repository checks (see investigation). CLI + live API + lifecycle: close the gap between factory/capsule checks and instructions after the runtime processed them. API-15 observes model requests, tool results and replies. API-12 adds a signed-in client and adjacent memory behavior. Browser: included the existing prompt readers only (API-13); no shell or other browser risk. No desktop app interaction.

## Environment details, deviations and triage

- Commits: e7b3b1df72 implementation, 6ef7491a61 durable E2E changes, ddcfeab638 and e02b9f2ffa decisions only. Target origin/personal, merge base 9ed7d842ee. No source merge. Followed SR-002 design and SR-004 evidence decisions, see investigation. D in commands is a private mktemp folder, H an empty HOME under D. Host = worktree with frozen dependencies. API-11 built from v1.5.21 git archive, isolated data. V and AGY as above.
- API-02/03: initial SDK contracts dist missing before collection. Narrow build restored it; integration preparation subsequently completed. DEC-006: executed remaining checks locally without waiting for load. Uptime readings in evidence; serialized heavy work, web workers capped at two. API-05 server production 0, tests 711/711 baseline. Web first Nuxt compiler SIGABRT; API-05-heap.txt shows measured V8 headroom. Reran unchanged project check with more young-generation space, same old-space limit: production 0, tests 84/84 baseline, cross-package 0. No baseline edit. See FU-001.
- Chrome: headless 159.0.8154.113, default 1440×900 en-US, isolated local backend and Nuxt. PLN-02 in API-13.txt shows the actual Project → Episodic transition, checked against project and workspace after launch; PLN-03 covers switching and clearing.
- CLI: API-15 generated temporary Vitest probes from the ticketed 978 probes and scripted-team-model. App import, GraphQL launch and WS send, real server, wait for run ID in catalog before next launch. Corrected the probe's initial long-folder assumption using IC-03. Four passes together; Grok 2.0.31 first failed to get daemon info in 15s before launch. Per DEC-006 same file, isolated Grok once: passed. DeepSeek separate. No runtime or timeout change.
- Codex: RUN_CODEX_E2E=1. HOME under D, only symlink to host auth.json under .codex. The suite creates its own CODEX_HOME with a symlink, never a copy. Initial L (scratch under tests/.tmp) ran the extensionless recorder as ESM, so availability was false. Reproduced the first require alone; see API-12-codex.txt. Set L to mktemp under user home outside any package and system temp; same suite, recorder functional.

## Durable Coverage Changed In The Codebase

Updated only (first two in 6ef7491a61):
- API-03: autobyteus-server-ts/tests/e2e/agent-definitions/agent-definitions/agent-semantic-memory.e2e.test.ts — complete a task, observe catalog, verify exact later placement and open it.
- API-04: autobyteus-server-ts/tests/e2e/projects/collaboration/collaboration-prompt-wording.e2e.test.ts — stop collaboration snapshots at either memory heading.
- API-12: autobyteus-server-ts/tests/e2e/runtime/memory/agent-semantic-memory-live.e2e.test.ts — TESTING rule 9 baseline fix 15c3351fef. Codex default auto_review approved the control before the fixture could deny it. Select user review only in the disposable config. The Team root had status but not the completed member turn; listen on memberStreamPath. Kept all assertions. Same file alone on retry per DEC-006.

No additions, moves or removals. Test review Not Required — direct low-risk route. Group evaluation in investigation. No legacy path, persisted format, permissions, migration or release change; API-11 tested existing upgrade readers because of prompt use.

## Dependencies Mocked Or Emulated

- Scripted AGY and runtime doubles in repository cases isolate instructions and keep launches repeatable. Not proof of provider behavior.
- API-15 uses test homes and loopback inference with synthetic credentials: installed Claude, Codex, Grok and AGY (real turn, stand-in for auxiliary discovery), native custom provider on the built server; installed dsh via the in-process server with DeepSeek relay destination redirected. MCP catalog tool confined to scratch files. The endpoint extracts the named path and requests the read; it does not invent the files or the results. This proves transport and readability with the configured tool, not new access or autonomous model behavior. API-12 covers a live service separately.

## Ticket cycles

API-14-cycles.txt, --ticket on clean tracked HEAD 15c3351fef, target origin/personal 64adb0d798 (only ticket documentation since merge base 9ed7d842ee). Exit 0, no new reciprocal pair. Agree with IMP-02 on all three findings: depth 1 (81 members), catalog → config is the existing configured memory root dependency. Depth 2 (249), service → config and backends → service centralize lookup. Depth 3 (281), five runtime clients of the same service; no new membership at any depth. Accept; no return edge added. Delivery still checks integrated mode.

## Temporary methods and cleanup

- API-15 generator retained as evidence because these programs and homes are not repository prerequisites. Removed temporary .ts/.mjs files. Probe Studio processes stopped and test roots removed (including the interrupted probe). API-13 closed Chrome and both services and removed its backend data, see API-13.txt.
- Test-created live configuration, authentication links and scratch roots removed. No user login data copied. No vault start. Removed run-owned scratch including released fixture, probe screenshots/logs and untracked SDK/Brief build outputs. Normal ignored build, test and dependency caches in the worktree not treated as source changes. Run test:integration:prepare again before integration suites that need those outputs.

## Latest Authoritative Result

**Pass** — API-REV-001, Medium / Low, direct to Delivery, no release. 492 selected repository checks (including Node script tests, before broader runs), 5 live Codex, 3 browser and 6 real-program cases passed, in addition to the 361 implementation tests reused. Counts use final results only, excluding retries, skipped cases and gates. DEC-006 (AC-003,004 and gates) and DEC-007 (AC-003), requested and decided 2026-12-30. No gaps due to load. Real Anthropic reactions not tested as accepted in DEC-007. No remaining in-scope failure.

The catalog updates asynchronously. The live suite does not wait for a catalog on restore or the immediately following Project B start; those prove adjacent semantic continuity, not guaranteed catalog timing. The later Team request named the catalog and its contents were checked. API-03 and API-15 explicitly wait for a prior listing. This change only promises the section when the file exists at composition.
