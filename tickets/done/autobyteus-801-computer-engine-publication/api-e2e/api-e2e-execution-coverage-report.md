# API/E2E execution — autobyteus-801

## CEL — reused, not rerun
Delivery completed before transfer (17:09:24–17:16:46 UTC, exit 0, 440.01 s Vitest). Verified same tag 875e43a795, digest 8e2708aa…00d9, no diff between extracted packages. See evidence/delivery-cel/{00-baseline.txt,cel-start.txt,cel.log,CEL-*.json}; per-case JSON has its case name, QR-001 prefixed CEL-. Built tag, test-signed catalog, four pinned files, scripted AGY + actual VM, engine-only Docker. Not a real provider or a 60-second-client test. Test update versions synthesized as in computer-engine-live.e2e.test.ts, not published upgrades.

| Case | Outcome | Observation |
|---|---|---|
| CEL-01 | Pass | Refusals, no record or host Docker |
| CEL-02 | Pass | Staged install 31.312 s |
| CEL-03 | Pass | Cold 149.498 s including image, warm 2.417 s; disk, RFB View/Control |
| CEL-04 | Pass | Stops 3.302 s, restart to ready 13.311 s |
| CEL-05 | Pass | Restart cleans orphan, keeps workspace; next 15.290 s |
| CEL-06 | Pass | Off refuses; On creates in 14.893 s |
| CEL-07 | Pass | Same-pin update; next 14.670 s |
| CEL-08 | Pass | Remove clears VM and files |
| CEL-09 | Pass | SIGTERM and SIGKILL during creation; clean after restart |
| CEL-10 | Pass | Remove during boot 0.555 s; create cancelled |
| CEL-11 | Pass | Off during pull 3.163 s; no residual record |
| CEL-12 | Pass | Update joins stop |
| CEL-13 | Pass | Update cancels boot in 0.202 s; next 11.858 s |
| QR-001 | Pass | With image present: 2.417, 13.311 and 11.858 s, all ≤30 s. Cold pull excluded. |

CEL-cleanup.json: no machine processes or volume left. Before additional runs: coverage/directness/realism/fixture/recovery/UI/durable 65/90/70/95/95/90/85 = 84.3%. Broader required: real model and control plus remaining Mac suites.

## Mac implementation and evidence
Post-release check only. No product, durable test or archived ticket change. Existing macOS Apple silicon account; not a new account test. Baseline, digest, pins and build/vault capability: evidence/00*–03*, uptime-install.txt. Published computer-engine-1.0.0.tar.gz: 16,326 bytes, 8e2708aa27016ce9d91f8ebd70d36b21330729352049d1c591c4828b249800d9; matches release checksum. No .env provider reads or Docker Desktop calls. Tag v1.5.17 875e43a7959e6d81e5fff61ecfafe4e8e91e5fc6 at /private/tmp/a801w, Node v22.23.1 / pnpm 10.28.2; pnpm install --offline --frozen-lockfile --child-concurrency=2 followed by AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault pnpm test-vault status (includes server build). Initial inherited install was incomplete (missing prisma executable); finishing the frozen install resolved it. Initial vault-status attempt on original checkout had unrelated missing modules; it is not release evidence. Heavy runs serialized, one Vitest worker, uptime in evidence and progress log. All temporary source and command files under evidence/probes; not proposed for merge.

### AG-01 — actual Claude Agent SDK / MCP on a fresh install
From tag checkout: temporary test under autobyteus-server-ts/tests/e2e/computers/, launched via evidence/probes/agent.sh. Test-owned node, test-signed catalog of the published files, 60-byte root, staged pins, test-vault API auth, isolated Claude config, only three computer tools requested. Haiku, lowest Claude tier; no model-specific client timeout setting. Script deadline 650 s observes the turn; it does not extend an MCP call. See evidence/agent.jsonl timestamps and evidence/agent-answer.txt (guest reply from the test node’s own journal; used as an independent assertion).
- Attempt 1 (first.ts): install 34.120 s, create tool failure within 20 ms, no record; no argument trace so not attributed. Cleanup clean.
- Attempt 2 (probe801.e2e.test.ts): install 29.326 s. First model call requested AutoByteus with an invalid empty package list and received COMPUTER_ARGUMENT_INVALID in 9 ms. This was an argument refusal, not a VM failure. In the same turn the agent corrected to sharedFolders:[] for a plain computer.
- Valid cold call **138.747 s**, TOOL_EXECUTION_STARTED 17:32:16.541 → TOOL_EXECUTION_SUCCEEDED 17:34:35.288 UTC. Same id cmp_97104874c0 used in the next tool invocation. No 60-second timeout here. run_in_computer ["hostname"] succeeded in 74 ms; exit 0, timedOut false. Model returned 6ea7fe70f68d, matching engine-only docker exec on the exact container. This proves an answer, not merely a ready record. It does not show how other clients handle long calls.
- Probe limitations: timeout in agent.jsonl is a substring search, true even on the field name timedOut:false. Use tool success events and agent-answer.txt for the command result. The temporary probe's SEGMENT_CONTENT-only collector returned empty text, so its modelKnew* flags and final text assertion cannot assess delivery. The actual journal's tool result and final reply are the oracle. No source fixes made.
- Agent destroy on the same ID took 238 ms; zero records, no host Docker calls, extension removed, node exit 0 and zero VM processes. Both temporary Vitest probes exited 1 (evidence/{first,agent}.log); the second failed only on text extraction. Rechecked actual tool success, IDs, hostname, control marker and cleanup together using node probes/check-agent.mjs from evidence/ → check-agent.txt **Pass**. This is a separate evidence check, not a green Vitest run.
- AG-02: native computer-use access **not proven** (browser host unavailable, cgWindowNotFound on isolated Chrome for Testing window by name and path). No live app or personal browser interaction. Two test profiles launched, stopped by exact PID when termination did not exit. Browser input **proven over the product desktop stream**: the project RFB helper received a framebuffer, typed about:blank#801control through Control and verified the marker in the guest Chromium tab list (agent.jsonl: screen typed=true, mode=test RFB). The 210-second viewer window after command success was for the manual test; not part of create time or removal.

## Other suites
evidence/probes/rest.sh runs suites serially with one worker. test-engine-host.mjs installs 1.0.0, using verified staged files. Only dedicated tests/.tmp and scratch testtmp exposed to this helper; test client with explicit socket and command under /private/tmp/a801/helper. No user temporary directory, parent checkout, real home or vault exported. PLC, MIG, RDC and DSK use the test endpoint through their respective test fixtures. RLY and SKL install their own engines. probes/images.sh adapts 808 node-image.sh and node-images-skl.sh to build two fixture tags from the v1.5.17 server image with worktree dist files, differing release-identity files. probes/old.sh uses 808 probe URLs for SKL older binaries. The progress log lists loads and exit codes.
- Out of platform: computer-engine-linux-folders-live.e2e.test.ts, needs Linux, KVM and a different physical disk.
- Per receipt (skip provider-key suites except the one actual agent): computer-live.e2e.test.ts CMP-01…09 uses live Anthropic, OpenAI and xAI through relays. computer-desktop-live.e2e.test.ts DSK-06 delegated paid loop and DSK-07 additional Sonnet/skills sign-in journey also omitted. The keyless relay cases do not prove paid inference. AG-01 does not prove delegated or multi-provider calls.

Each case has its own JSON at evidence/<suite>/<ID>.json and Vitest line with duration in evidence/<suite>/run.txt, unless stated otherwise.

| Cases | Result | What to check |
|---|---|---|
| PLC-01,02,03,04 | Pass each | Plain computer 5.597 s ready (preloaded), browser, read-only input; command timeout isolates earlier job, idle sweep, restart removal |
| MIG-01 | Pass | Sandbox migration cleans test records, preserves results, second start unchanged |
| RDC-01,02,03 | Pass each | Only old containers belonging to synthetic node removed, second start does nothing; unresponsive CLI warning path. In disposable engine, not real Docker Desktop |
| DSK-01,02,03,04,05 | Pass each | Creator-only list, 2.425 s ready; 1920×1080 View ignored keys, Control opened about:blank#dsk02control and updated use; watched guest removed at 165 s, typed guest survived, removed 76 s after input stopped. Phone denied, unknown/removed and fifth streams rejected, fifth computer refused |
| RLY-01,02,03,04,05,06,07 | Pass each | Install/load ARM64 fixture, peer pairing/read-only folder, scripted provider relay, delegated file return, no test credential seen by scan, kept identity and relay after restart, teardown clean (RLY-cleanup.json). Does not test paid model availability |
| Stock SKL-01 | Fail — pre-existing test mismatch FU-801-07 | Twice on fresh nodes. SKL/stock-only.txt shows exactly +missing:false. See shared-folders.ts:45/126/343, tests/unit/computers/shared-folders.test.ts:111, commit b760e354e7, 792 design. Current contract, not a 1.0.0 engine defect. |
| Stock SKL-02 | Pass | Installed older pins; shared root deleted intentionally. |
| Stock SKL-03,04,05,06 | Fail each, cascading | SKL/run.txt: alpha absent, undefined path, missing computer ID, alpha absent. SKL-01 never completed fixture setup. |
| Stock SKL-07…12 | Not tested to completion | Stopped invalid stock sequence during 07 waiting on Research (never created); no records or VM processes. Wrapper exit 130; transient lima guard during node termination, then zero. Exact image detached manually (SKL/abort.txt). Standalone stock reproduction via bash probes/only.sh standalone returned exit 1, no volume or processes left. |
| SKLcheck 01…05 | Pass each, diagnostic copy only | List and access rules; older-pin install, cold 134.712 s then 2.418 s; live files 58 ms, VM grants, named and path sharing, pending change, engine stopped in 4.195 s on restart |
| SKLcheck 06…09 | Pass each, diagnostic copy only | Kept computer restarts in 12.115 s, same login. SIGTERM 3.269 s; files including last write persist, rebuild after folder change, agent can use but not remove kept computer |
| SKLcheck 10…12 | Pass each, diagnostic copy only | Paired node data across simulated release change, unknown image refused; machine disk retained after Lima 2.3.0→2.3.1 & Docker 29.10.1→29.10.2. Both files and login survive. Delete removes four volumes; extension Remove leaves workspaces by design. |

SKLcheck: temporary untracked copy probe801-skl.e2e.test.ts, only change shown in evidence/probes/expectation.diff, run via bash probes/recheck.sh standalone. The real suite simulates extension version transitions with the published server source; this is not a public upgrade claim. 12/12 passed, 487.40 s. This isolates a **test** problem, not twelve engine failures. Original remains unchanged. FU-801-07 for a separate ticket.

## Acceptance and result
**Published engine works on the tested Apple silicon account. Not an all-green stock run.** 14 lifecycle cases reused + 20 other independent stock passes (PLC 4, MIG 1, RDC 3, DSK 5, RLY 7). Count SKL separately as above; do not double count SKL-02. Real-agent path verified by the independent transcript check, not by a green harness. No high-risk finding. Read together with archived Phase B for app and signed public catalog: these suites repackage verified files for local signed catalogs and use staged dependencies. No claim for a fresh account, cross-platform behavior, other MCP clients, or a full public application update.
- Identity/availability: digest and build match, Phase B covers public card. Lifecycle/cancellation/recovery: CEL+QR. Temporary agent creation, command and removal: AG-01. Screen input and isolation: AG-02 + DSK, not a native-window pass. User files, sharing, kept node, login and update: SKLcheck. Relay and migration: RLY, MIG, RDC.
- Cleanup proven by evidence/cleanup.txt, helper.log, suite cleanup files and stock abort record. No helper containers before deletion. Zero limactl, only pre-existing VM 15163. No test disk mounted, test worktree, branch, profile, HOME, fixture or scratch runtime left. ~/.lima and ~/AutoByteus-Shared absent. Only reports retained. Delivery's separate checkout and files were not removed by API/E2E.
- Confidence, scoped to this Mac request: requirements 96 (real use plus lifecycle), directness 98 (published package, test catalog), integration 95 (real MCP; scripted relay upstream), environment 95 (tag plus app evidence, existing account), recovery 98 (interruptions plus retained state), desktop 93 (guest and previous app tests, no native window access this run), regression quality 90 (stale strict assertion needs follow-up). Mean 95%. Further gain needs the separate SKL update, another MCP client and a clean-account run, not release changes in 801.
