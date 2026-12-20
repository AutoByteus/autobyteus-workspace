# API/E2E Execution Coverage Report — autobyteus-779 part 2
## Round
**Round 3 in progress — CRR-006, merge intersection.** Prior API-REV-002 Fail, 76%, API-F02 (Grok launch). CRR-004; task_size=Large, architectural_risk=High.
First validation CRR-002/API-REV-001 failed at API-F01, now resolved. Base merged in IR-005. See api-e2e-coverage-investigation.md,
api-e2e-test-progress.md and api-e2e-revision-record.md. Commands in the first line of each evidence/api-e2e/API-*.log;
reused IMP evidence is one directory up. A pass of a targeted subset never counts a gated skip.

## Cases
| ID | Command / evidence | Result | Observation |
|---|---|---|---|
| API-01 | Reused, exact commands and paths in evidence/IMP-{15-tools,16-recheck,17-server,18-coverage,19-catalog}.log issued on macOS Node 22.23.1 | Pass for selected checks only | IMP-15: 140+89 after red; IMP-16: 34 incl. C8/relay, prepared build; IMP-17: 91 integration, 361 plus corrected NAS title rerun (1); IMP-18: 192+55+2 server/web; IMP-19 mapped test paths. No subsequent production edits to those paths through ff5de9e28c. No gated skips credited. |
| API-02 | Built nodes, private test HOME; exact commands in API-02a.log, API-02b.log | Pass (selection and lifecycle subset) | 3 + 2 passed. Script resolves synthetic key, server disables default; C8 fixed address, duplicate, restart and node choice, removal and grant refusals. Not a real run, timer or outage test. |
| API-03 | Built loopback nodes / exact commands in API-03a,b,c,d logs | Pass (24) | Qwen 1; provider incl. Gemini 6; applications 14 incl. API-21 and API-26; current-database negative import rollback and restart + removed provider 3. No live credentials. |
| API-04a–e | macOS isolated DB, Vitest; commands in API-04a,b,c,d,e logs | Pass on corrected fixtures | 04a,d real dsh + scripted DeepSeek: 2 each incl. hold A through removal and C on restore. 04b 409 duplicated label from a process-wide DB, corrected with a per-suite migrated DB; 04c 12 passed including native launch, resume and tool search. 04e runtime listing and server settings 19 passed. |
| API-04f–h | AC-002/006, UC-003/008, REQ-003/017; native SDK, REST, GraphQL, WS, persisted replay. API-04f.log, API-04g.log, API-04h.log | Fail round 1, resolved | 04f test incorrectly waited for idle (failure status is error per TFC-01). Corrected. 04g raw 401; 04h both own and connected reproduce, compare both pairs of expected vs actual strings. |
| API-05a,b | Server gate with IMP-16 shared build, hygiene, catalog, licensing. Commands in API-05a.log and API-05b.log | Pass for subset | Production 0; tests 848/275 at unchanged baseline (IMP-20 excess 20 gone). Hygiene passes (six missing imports gone). Catalog 3657 files / 65 groups. |
| API-01r2 | Reuse IMP-25-refusals,26-privacy,27-integration,28-gates logs | Pass for selected checks | c664113f97, unchanged runtime code: Codex team activation and failed restoration probes red→green, RUN_FAILED, application host/reentry/stop, build and gates. Complements 04m; not live execution. |
| API-04h-r2,04i | Same 04h first; stronger owner assertions next. Logs by ID | Pass (2+2) | Own and connected. Owner text on diagnostic ERROR, failed turn and replay; new choice on Continue. |
| API-04j–m | Real application backend, scripted provider, API-04j,k,l,m logs | Pass (4 final) | Initial fixture missing-key failures stopped at preflight. Delay input until after attach, remove key, then send. Agent and team member × absent and refused, first/later, Continue, reopen. See detailed record. |
| API-04n | API-04n.log | Pass (85) | Conversation order, web boundary. |
| API-02c | API-02c.log | Pass (1) | Two built nodes, real timer 60.1 s, fail cold, recover, revoke. |
| API-05c–g | Logs by ID | Pass after fixture corrections | Server and generated schema, harness no-key preflight. 05g: 0 production, 848 test diagnostics at baseline, hygiene and 3661 catalogued files OK. No baseline edit. |
| API-07a | API-07a.log and API-07a.png | Pass (subset) | Playwright real Chrome, EN 1512×859. Simulated 409 conflict, real create twice, edit, Use and confirmed remove; no value in writes' replies, no silent fallback. |
| API-08a,b | DEC-042, API-08a,b logs | Pass (2+1) | Server OpenAI, core DeepSeek. |
| API-08c–f | API-08c,d,e,f logs | Not Tested | Claude tool Mac/Linux. 08c auth only; 08f Anthropic 400 quota. DEC-043 beta only, FU-006. |
| API-08g,g2 | Logs by ID | Pass (1 Mac) | Missing CODEX_HOME directory broke discovery; create it empty. gpt-6.1-terra medium, TOOL_EXECUTION_SUCCEEDED, TURN_COMPLETED and actual workspace nonce. |
| API-08h,h2,h3,h4 | Logs by ID | **Fail – API-F02** | Grok catalog OK, creation refused. 08h4 ACP trace below. |
| API-08i | API-08i.log | Not Tested | AGY direct completion and positive relay, 429. DEC-044 pending; no further attempts. |
| API-08j | API-08j.log | Pass (1) | New node, four NO_KEY_IN_USE reasons. Not a tool call or proof of account refresh. |
| API-08h-r3 | API-08h-r3.log, same command as 08h3 after 882 merge | Pass on Mac | 2.0.25 unified, grok-4.7 real API key; TOOL_EXECUTION_SUCCEEDED and tool receipt verified. Supersedes 08h–h4. |
| API-08k | API-08k.log (one ordered file, empty HOME and TMPDIR) | Pass, 50 | GROK_VERSION_ROW 1.0.116, 2.0.25; both GROK_AGENT lines, both routes a provider-key turn cases. |
| API-08k2 | API-08k2.log (negative control) | Pass: expected refusal | Unreachable synthetic test selector: “Use a disposable vault only.” Exit 1 before installers, no suite skips credited. |
| API-05h | API-05h.log | Pass | 0 production; test diagnostics 845/274 exactly at baseline; 3665 catalogued tests, hygiene pass. Resolves IMP-32 excess. |
| API-04o | API-04o.log | Pass, 54 | Seven files: real Studio Grok replay 11, compaction replay 3, tool reopen 1, available runtimes 7, capability 4, integrations 5, admission 23. |
| API-08l | API-08l.log | Pass | Docker buildx Linux arm64 server-package including mobile web from tracked cc3b9c8399 sources. |
| API-08m,m2,m3 | API-08m,m2,m3 logs | Pass after probe setup fix | 08m probe tried ws as a direct dev dependency. Resolve transitive packaged ws 8.22.0. m2 no key then m3 Grok 1.0.106 real turn and tool receipt verified. |
| API-08n,n2 | API-08n,n2 logs, API-08l-cleanup.log | Pass | Codex 0.174.0 no key then gpt-6.1-terra medium real tool receipt verified. Container and volume inventory identical to before. |
| API-08o | API-08o.log | Not Tested | Live GitHub connection rejected at HTTP 401 before Grok script. DEC-045, FU-007; no retry. |
| API-02d | API-02d.log | Pass | Four Linux processes, two containers. UNENCRYPTED zero bytes, WRONG_NODE at same address. Follower Three, pin Two. TLS wire 16611/24270 bytes, no synthetic markers. |
| API-02/03/04 remainder | Separate from merger rechecks | Pending | Owner integrations, upgrade, team/Org, remote-delegation-two-server, sticky unrelated ERROR before next good key. |
| API-05/06 remainder | Desktop packaging | Pending | Fresh desktop build and IMP-14 marker retest. Shared E2E selection to reassess per directed merge scope. |
| API-07/08 remainder | User surface | Pending | Locales phone and desktop menu, keyboard and navigation, full sharing UI, negative relay. No real Claude, GitHub or AGY retries under current allocation. |
| API-08 other providers | DEC-042 missing keys | Not Tested | No live Mistral, Qwen, MiniMax, LM Studio, Serper or Vertex Search; no implicit substitutions. |

## Routing Classification / Tested Builds And Environments
task_size=Large, architectural_risk=High, reviewed. Root of codex/autobyteus-779-vault-provider-discussion;
base b2d014b1be; product through 306d6d04e7; reviewed ff5de9e28c; 8d119a1758 adds DEC-042 docs only;
E2E changes through 893692109b. Logs start with actual HEAD before committing test changes, command and date.
Commands run at repository root; the abbreviated prefix in logs means
`env -i PATH="$PATH:/usr/sbin:/sbin" HOME=<empty scratch home> TMPDIR="$TMPDIR"` followed by the command
(for API-05 a bash -c wrapping that command). macOS arm64, Node 22.23.1, pnpm 10, one worker.
Round 1 only: test launch credentials and synthetic keys. 04h uses an in-process studio API and a second built HTTPS node.

Round 2: SR-032–035, ARCH-REV-004–007, IR-003/004 c664113f97, 2c7eed4922, CRR-004 c4731c8965.
Reuse IMP-27 dist. Test commits 4aed9e40e5, cf2bda28d2, 08865b1917. 08 live gates use one copied
0600 access file in temporary HOME and the DEC-042 loopback address, no login, no real data roots.

## Historical classification — API-F02, CR-006 resolved on Mac by 882 and API-08h-r3

**Requirement Gap (likely prerequisite in the existing Grok ACP integration); Solution Designer after
focused failure-origin review by Code Reviewer.** Not a request to change UC-014, REQ-015 or AC-015.
Grok with a key on a signed-out connected node is Supported Normal. Without readiness it cannot run.
The mechanism failing is the existing Grok MCP readiness contract, not a demonstrated credential refusal.
Do not infer base test results: the normal-node API-key choice did not exist on base.

Reproduce on macOS, Grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified], after the server build:
use a new empty ISO_HOME with .autobyteus-test/ mode 0700, install the designated access file there
as vault-access-key mode 0600 per DEC-042 (no sign-in files), then from repository root:

```sh
env -i HOME="$ISO_HOME" PATH="$PATH:/usr/sbin:/sbin" TMPDIR="$TMPDIR" \
  AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780 RUN_VAULT_TOOL_E2E=grok_build \
  pnpm -C autobyteus-server-ts exec vitest run --no-watch --maxWorkers=1 \
  tests/e2e/runtime/runtime-management/key-vault-runtime-tool.e2e.test.ts -t 'AC-015: a live'
```

Expected real file-writing turn and workspace receipt. Actual: agentRuntimes has the choice and label,
catalog offers the model, createAgentRun.success false before any prompt. 08h/h2 offered
grok-4.20-0309-non-reasoning; 08h3 repeated with the project's grok-4.7; AgentCreationError.
08h4 used an isolated GROK_BUILD_COMMAND pass-through forwarding both stdio streams to that same
real CLI, recording method names and MCP count only. One server sent; _x.ai/mcp_initialized returned,
no _x.ai/mcp/server_status, then ACP_MCP_SERVER_NOT_READY. Not evidence of provider outage.
Read: autobyteus-server-ts/src/agent-execution/backends/grok/grok-build-session-profile.ts:52–65
and grok-build-mcp-readiness.ts:4–18 only accept that per-server event. Unchanged since b2d014b1be.
acp/session/acp-session-launcher.ts:161 waits, acp-agent-session.ts:173 rejects after 15s.
Version exceeds the minimum; Dockerfile.monorepo installs latest. Whether a generic notification
actually means this MCP service is usable remains unproven; do not bypass the check. Rerun 08h first
after disposition, then real Linux CLI. No production edit or temporary observer shipped.

## Historical Classification — API-F01 (resolved via CRR-003 Design Impact and CRR-004)
**Local Fix recommended, implementation engineer; request focused failure-origin review.**
Reproduction from repository root after server build, temporary HOME, no live gates:
```sh
env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
  pnpm -C autobyteus-server-ts exec vitest run --no-watch --maxWorkers=1 \
  tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-resume.e2e.test.ts -t 'AC-002: Use'
```
- Start two runs with key Test. Stop one, select Work via REST, and on the connected node explicitly check the connection.
  At Anthropic's fetch boundary, the running run still presents Test; a new and restored run both present Work.
  Return an Anthropic-shaped 401 for Test. The live TURN_FAILED.key_problem has KEY_REJECTED_BY_PROVIDER,
  correct ring, label and vault. CONTINUE_TURN uses Work and completes. Stop; query agentRunHistoryPage.
  One replayed failure with the same structured problem. Marker scan of these frames and replay passed.
- Final assertion at line 508: both live and recorded message should explain refusal, label, vault and remedy to
  readers without key_problem (REQ-017, C11, DS-007). Both instead say “Error in Anthropic streaming: Error: 401”
  plus the provider's JSON with “invalid x-api-key”. API-04h.log shows both pairs, local and shared. No assertion
  about the localized card (not exercised) and no evidence here of a leaked key.
- Cause indicated by autobyteus-server-ts/src/agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts:106–114:
  it reads the problem but uses error.message unconditionally. The SDK wrapper supplies provider text; history-run-events.ts:92–93
  passes the recorded message and problem separately. The test only substitutes provider HTTP; it does not fabricate the failure,
  status, credential lookup, Continue or history. Review C-07 before correction: application streams must not gain vault
  metadata unintentionally. C-07's assumption that the English text already reaches all key failures does not hold for this refusal.

## Acceptance-Criteria Proof
Criticality for sign-off of the changed vault; unchanged regressions and delivery remain required at their stage.
| AC | Critical | Cases / evidence and scope | Result |
|---|---|---|---|
| 001 | Yes | 02a,b and 03c metadata, 07a value-free writes, no combined Others inventory or unreadable UI | Not Proven |
| 002 | Yes | 02b duplicate, 04h-r2 + i SDK sequence Test/Test/Test/Work/Work, no restart | Proven |
| 003 | Yes | 02b pinned choice across reboot; 02d concurrent A follows Three while B retains Two | Proven |
| 004 | Yes | 07a confirmed removal with no fallback, 02b removed active key, 04d no-key restore, 04m missing-key run | Proven |
| 005 | Yes | 02b Mac, 02d Linux default off, no-other-computers reason, on with grants, incomplete and both refused when off | Proven |
| 006 | Yes | 02c real run and marker scans on client, 04i owner stream/replay, 04m application isolation. All refusal texts not seen | Not Proven |
| 007 | Yes | 02b real grant and refused changes, 02c DELETE followed by new run denied after 60.1s; one-click UI not exercised | Not Proven |
| 008 | Yes | 02c success when offline and warm, restart, VAULT_NOT_REACHABLE, recover, decoy never used | Proven |
| 009 | Yes | 02d two network namespaces on private IPv4 LAN, TLS byte capture; 02b invalidated grant. Not physical Wi-Fi or public TLS | Proven |
| 011 | Yes | 01 startup gate and 03d import/restart, not full old-release C7 upgrade | Not Proven |
| 013 | Yes | 02a,b script and read-only node, 08a,b real server and core, 08g2 actual test instance. Check explicit offline naming on test harness | Not Proven |
| 015 Grok | Yes | 08h-r3 Mac 2.0.25, 08m3 Linux 1.0.106 actual turns, 08j/m2 reasons. 08k instructions + MCP + answer both lines, synthetic relay | Proven |
| 015 Codex | Yes | 08g2 tool receipt Mac, 08j no-key reason, Linux 08n/n2 | Proven |
| 015 Claude | Yes | 08c–f Not Tested quota; Mac and Linux real turn deferred FU-006 | Accepted Unverified Risk — DEC-043 beta only |
| 015 Antigravity, 016 | Yes | 08i Google 429. IMP-17 peer Gemini query case is not an AGY turn. DEC-044 needs user; relay negative still due | Not Proven |
| 017,018 | No | 04e settings, 01 and 03c application, IMP-31 relay and MCP integrations, 04o. UI remaining | Not Proven |
| 018 live GitHub | No | 08o Not Tested: rejected token. Real API/git and removal/stop deferred FU-007 | Accepted Unverified Risk — DEC-045 |
| 019 | Yes | 03a–c Qwen, application read/update incl. API-21/26, not complete owner matrix or UI | Not Proven |
| 020,021 | Yes | 07a only wide English Key Vault; full menu and locales pending | Not Proven |
| 022 | No | Delivery-owned beta only, no merge or publication in validation | Not Proven |

010, 012 and 014 removed upstream. DEC-044 is not an acceptance.

## Validation Confidence Scorecard
| Category | Repository | Final | Support and gap; next proof |
|---|---:|---:|---|
| Requirements and AC | 62% | 65% | 02–04 resolved C11; 07 and 08 extend direct proof but Grok fails |
| Changed boundaries | 78% | 80% | Real native, SDK and WS; UI writes, missing Grok, package |
| Integration realism | 78% | 86% | Real two-node/timer, paid server/core and Codex; remaining CLIs |
| Environment, identity and fixtures | 72% | 78% | Isolated Mac, real sharing grants and signed-out homes; no Linux |
| Failure and recovery | 89% | 89% | Refusal, recovery, Continue and outage, remaining runtime failures |
| User surface | 30% | 48% | Unit evidence plus wide EN writes only; fresh desktop and interactive checks needed |
| Durable coverage | 81% | 86% | Owner/app, outage, read-only and CLI gates; other CLI and web probes still pending |

Mean 490/7 = **70%** repository, 532/7 = **76%** final. Below 95%, categories below 90%, a critical failure.

## Broader Validation Decision / Desktop Application Validation
**Required and partially executed.** 07a real Chrome with throwaway studio and frontend; 08a–i external
providers via DEC-042. Necessary because neither CLI events nor provider refusal modes can be inferred
from scripted adapters. API-F02 is decisive. Fresh clone with frozen release build sequence,
isolated desktop launch and Settings on phone and desktop, LAN and Docker proof on corrected build still due.
No release or signing attempted.

## Persisted-Data Transition Checks / Compatibility
03d import, restart and removed provider; 02b saved node choice, 04h replay. Not a substitute for C7 Default labels,
mode, region, serving settings and rollback from a release-shaped database. C8 folder is retired, not a second read path.
No compatibility layer added. Root folder instructions obsolete, not a basis for live tests.
## Dependencies Mocked Or Emulated / Temporary Methods And Cleanup
Scripted Qwen and Anthropic HTTP and DeepSeek endpoint, CLI fixtures in 04e: deterministic choice, refusal and routing,
not external billing or tool execution. Suite teardowns closed WS and nodes, removed owned runtime roots and synthetic
access files. Scratch diagnostic directory retained with non-live HOME caches and full local logs at paths in evidence,
excerpts committed. Round 2 copied only the authorized 0600 DEC-042 access file without reading its contents; that copy
was unlinked. Owned live harness and per-test roots removed. Browser probe reported cleanup. API-08h4
temporary observer deleted. One AGY prompt, five internal retry log entries; terminated only the isolated agy
identified by open files under its unique test root. No Docker or packaged desktop started; no change to
provisioning node, real CLI homes or old vault.
Pre-existing untracked SDK and Brief Studio dist folders left alone.
## Durable Coverage Changed In The Codebase
Round 1 exact path manifest below: A added, M updated, D removed; diff `git diff 8d119a1758..893692109b`.
02 covers node-access and helper key-vault; 03 provider/Qwen, migration and application; 04 runtime/settings and
test-keyrings. Live-only fixtures, harness and invocation comments are preparation for 08, not executed coverage;
web probes pending 07. C8 removes editable folder mode, so test-vault-editing was deleted and test-vault-selection
replaced by fixed HTTPS read-only and sharing lifecycle assertions; C13 REST replaces deleted provider writes.
```text
M	autobyteus-server-ts/tests/e2e/applications/app-config/application-configuration.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-claude-background-task.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/computers/plain-computer-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/credential-proxy/github-credential-proxy-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/credential-proxy/github-credential-proxy-runtime-shells.e2e.test.ts
A	autobyteus-server-ts/tests/e2e/helpers/key-vault.ts
A	autobyteus-server-ts/tests/e2e/helpers/live-test-home.ts
M	autobyteus-server-ts/tests/e2e/helpers/mixed-delegation-live.ts
A	autobyteus-server-ts/tests/e2e/helpers/test-keyrings.ts
M	autobyteus-server-ts/tests/e2e/integrations/github-private-repository-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/integrations/github-private-repository-docker-node.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/integrations/github-private-repository-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/llm-management/qwen-configuration-lifecycle-graphql.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/mcp/mcp-github-remote-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/model-routing/blocked-router-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/projects/collaboration/delegated-run-outlives-delegator-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/agent-runs/lost-session-renewal-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/agent-tools/long-command-time-limits-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/agy-delegated-background-task.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/agy-skill-definition-changes-transport.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-prompt-caching-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-resume.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-claude-5-5-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-tool-search.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/background-tasks/autobyteus-background-task-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-effort-only-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-streaming-session-lifecycle.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-delegated-background-task.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-self-started-turn-lifecycle.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/collaboration/mixed-task-delegation-approval-and-team.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/collaboration/mixed-task-delegation.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/compaction/autobyteus-compaction-cache-reuse-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/compaction/autobyteus-compaction-token-reading-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/deepseek-harness-collaboration-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/deepseek-harness-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/deepseek-harness-scripted-provider.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/mcp-and-tool-lists/live-tool-list-updates.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/memory/agent-semantic-memory-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/memory/search-memory-default-tool-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/orgs/org-container-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/runtime-management/available-agent-runtimes-graphql.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/skills/live-skill-definition-changes.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/skills/skill-update-notice-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/teams/team-run-follows-definition-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/secret-management/node-access/environment-key-source.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/secret-management/node-access/provider-secret-lifecycle-graphql.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/secret-management/node-access/real-e2e-provider-capabilities.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/secret-management/node-access/removed-remote-provider-leftover-startup.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/secret-management/node-access/server-restart-secret-lifecycle.e2e.test.ts
D	autobyteus-server-ts/tests/e2e/secret-management/node-access/test-vault-editing.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/secret-management/node-access/test-vault-selection.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/server-settings/server-settings-graphql.e2e.test.ts
M	autobyteus-web/tests/e2e/composer/chat-composer-polish-probe.mjs
M	autobyteus-web/tests/e2e/llm-providers/model-list-journeys-probe.mjs
M	autobyteus-web/tests/e2e/phone/mobile-conversation-order-live-cases.mjs
M	test-support/live-e2e/live-e2e-harness.ts
```
Round 2 additions and edits (c4731c8965..08865b1917). No product file changes. The model routing
probe was adapted but not run. The browser case that ran was provider-api-key-save. 05g predates the
final reduction of diagnostic tags; 08j covers deterministic startup afterwards.
```text
A	autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-key-problem.e2e.test.ts
A	autobyteus-server-ts/tests/e2e/helpers/anthropic-stream.ts
M	autobyteus-server-ts/tests/e2e/helpers/key-vault.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-resume.e2e.test.ts
A	autobyteus-server-ts/tests/e2e/runtime/runtime-management/key-vault-runtime-tool.e2e.test.ts
A	autobyteus-server-ts/tests/e2e/secret-management/node-access/shared-node-outage.e2e.test.ts
M	autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs
M	autobyteus-web/tests/e2e/llm-providers/model-routing-settings-probe.mjs
M	autobyteus-web/tests/e2e/llm-providers/provider-api-key-save-probe.mjs
M	test-support/live-e2e/live-e2e-harness.ts
M	test-support/live-e2e/run-live-e2e.mjs
```

## Round 2 detailed execution — c4731c8965

Prior result API-REV-001. Evidence below supersedes round 1 only as rerun.

**04h-r2** (API-04h-r2.log, same command as 04h, macOS Node 22, IMP-27 dist): 2 passed without test changes. API-F01 original raw text resolved, application extensions followed below.

**04i–m**: API-04i.log owner WS ERROR and TURN_FAILED both passed; API-04j.log first application 401 passed. 04k/l missing launch initially exercises only requireRunnable, not a run (04k/l logs, page routes redacted). 04m.log 4 passed with removal after attach, first and subsequent failures, Continue, binding lastErrorMessage and reopen on agent and member. Reuse 25–27 probes for Codex activation/refused restore paths.

**02c** API-02c.log: AC-006/007/008 built Studio native to SDK loopback. Three remote calls (warm, down, recovered), cold restart failure and ACCESS_KEY_REFUSED after 60.1s, no fallback, marker-free logs/DB/workspace. **04n** API-04n.log: 85 passed, 3 integration files plus web boundary, warnings for duplicate imports/Vue inject and absent scratch memory; no failures.

**05c,d**: 05c new test diagnostics (unknown GraphQL results), 05d typed without baseline change and regenerated schema matches. No new server diagnostics.

**05e,f**: initial preflight failed at first GraphQL request, before any provider operation. Giving the child
Vitest process the synthetic test node's launch owner for its loopback port alone makes the no-key preflight pass.
**Interim gate:** 04h and app recovery green, but AC-013/015/016 and UI unproven, confidence below 90%.
Broader proof required (API-06/07/08); start with repository-resident live and browser probes while closing 05.

**08a,b**: DEC-042, isolated access file only, 08a OpenAI live server harness preflight and pong 2 passed, 08b DeepSeek Flash direct TypeScript 1 passed. No tool or relay proof implied. See API-08a,b logs.

**API-08c–f — AC-015 / Claude paid tool: Not Tested (usage quota), DEC-043 accepted for beta only.**
08c deterministic fresh-node auth query: four API-key choices have NO_KEY_IN_USE. 08d–f with
DEC-042, isolated HOME, no Claude login, real Haiku and throwaway workspace. 08d reached an error,
08e HTTP 400, 08f identified the refusal: “You have reached your specified API usage limits”.
Actual test invocations red, no successful tool call, not proof of product failure. No more Claude calls on
this allocation. 04m covers synthetic refusals; IMP-16 covers relay; neither proves a real tool finished.
Recheck after quota reset before stable per FU-006. Evidence files API-08c.log to API-08f.log.
**08i**: Not Tested AC-015 macOS/Linux Antigravity and AC-016 real positive relay; one direct gated run, CLI reported 429 Quota exceeded RESOURCE_EXHAUSTED. No further AGY provider attempts. Evidence decision requested.

## Previous result (prior to merge)
**Fail, API-REV-002, 76%, API-F02.** Request focused failure-origin review, not passing-test review.
DEC-044 is an independent open evidence decision, not a cause of this failure. No credentials requested.
Next round begins at the real Grok launch on the reviewed resolution, then the remaining cases above.

## Round 3 — CRR-006 merge intersection in progress
- API-F02 disposition: CR-006 PRE-001, 882 already on personal. Merge 08450c177b (bea9be9978 +
  02ef7b30b0 including 7d95038b99) then 58b7928b5c; implementation evidence bfd99794a4, reviewed
  3a2186ba07. No design change from SR-035 ARCH-REV-007. Earlier result remains historical.
- Reuse evidence/IMP-29-merge.log for reviewed build, IMP-30-launch.log for 518 targeted units,
  IMP-31-proxy-web.log for 69 proxy and MCP cases plus 11 web, IMP-32-type.log web only and
  IMP-33-gates.log for unchanged contract dist, generated schema, licensing and cycles. These exercise
  the merged production code. The only new edit is the incoming real-versions E2E, not a web import.
- API-08h-r3.log **Pass**. First run, unmodified 08865b1917 regression on merged dist. Grok 2.0.25
  unified (public 1.0.116), grok-4.7, macOS, disposable signed-out HOME, fixed DEC-042 sharing node.
  TOOL_EXECUTION_SUCCEEDED, FILE_CHANGE, TURN_COMPLETED, verified receipt contents. No readiness
  refusal. Removed the test-only access file. No other paid provider, quota retries or user login.

- Repair cc3b9c8399, autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts.
  Replaced stale kind, mutation and isRelayed spy. Reject a captured selector before starting;
  openFixtureKeyrings separately rejects testTarget, owns a migrated DB and closes it. One synthetic REST
  key, direct → updateServerSetting API key → real relay (local xAI endpoint checks paired marker)
  → sign-in. Both actual CLIs installed by their official installers in the temporary tree and cleaned
  by the suite. 08k2 exercised only the precondition; expected rejection, not a substitute for 08k.
- 04o replays recorded traffic or controls CLI responses; it proves downstream callers, not the live tool.
  05h server and shared prerequisites rebuilt after repair and unchanged baseline; no new web import.
- API-08o AC-018 **Not Tested** live GitHub leg: scripted Grok, DEC-042, connectIntegration returns
  TOKEN_REJECTED (delivery-definitions.ts:122 only for provider 401; integration-connection-service.ts:112).
  Red invocation, blocked before tool launch. 04o built server and IMP-31 prove only synthetic paths.
  SD DEC-045 accepted live GitHub gap, 5b43008aa2; FU-007, no retry.

- Linux commands and probes: see API-08l,m,n and API-02d logs. Disposable scripts under the run scratch
  path recorded in API-02d.log, using the repository test owner attachment. Docker Desktop, local
  autobyteus/autobyteus-server:1.5.16-beta.1 read-only /opt/autobyteus/server-package overlay; no
  public launcher. 08m/n: bash lin.sh <grok_build or codex_app_server> <empty or launch> <case>;
  fresh container per check. linux/probe.mjs starts the packaged dist/app.js with temporary roots, selects
  api-key and checks server auth, model offer, actual launch, WS and the exact nonce file in a blank
  workspace. For launch alone install DEC-042 access file via stdin to temporary private container HOME
  and use https://host.docker.internal:29780. Server stopped 0, containers and copies removed.
- 02d used no external credentials. lan.py and lan/lan.mjs started two containers on one private internal
  IPv4 bridge with separate test homes for two nodes each. The sharing end forwards raw TCP on 8443 to
  one of two built servers. Plain http sent nothing. Switching that destination to the other node before
  connect gave WRONG_NODE; changing back allowed both grants. Measured sharing responses, forced
  connection checks, owner-vs-node choices, refused mutation and resolved a synthetic marker with the
  actual client. Searched the captured bytes in each direction for all three synthetic values, both
  bearer components, authorization and shared route; no matches. Only counts retained, tmpfs dropped.
  No physical second host, Tailscale or publicly signed reverse proxy tested.
