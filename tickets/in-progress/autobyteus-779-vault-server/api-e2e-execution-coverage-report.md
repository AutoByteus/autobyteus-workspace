# API/E2E Execution Coverage Report — autobyteus-779 part 2
## Round
First validation, CRR-002, Large / High, no merge. See api-e2e-coverage-investigation.md for basis and plan, api-e2e-test-progress.md for progress.
Evidence under evidence/api-e2e/ unless otherwise noted. No previous result.
## Cases
| ID | Command / evidence | Result | Observation |
|---|---|---|---|
| API-01 | Reused, exact commands and paths in evidence/IMP-{15-tools,16-recheck,17-server,18-coverage,19-catalog}.log issued on macOS Node 22.23.1 | Pass for selected checks only | IMP-15: 140+89 after red; IMP-16: 34 incl. C8/relay, prepared build; IMP-17: 91 integration, 361 plus corrected NAS title rerun (1); IMP-18: 192+55+2 server/web; IMP-19 mapped test paths. No subsequent production edits to those paths through ff5de9e28c. No gated skips credited. |
| API-02 | Built nodes, private test HOME; exact commands in API-02a.log, API-02b.log | Pass (selection and lifecycle subset) | 3 + 2 passed. Script resolves synthetic key, server disables default; C8 fixed address, duplicate, restart and node choice, removal and grant refusals. Not a real run, timer or outage test. |
| API-03 | Built loopback nodes / exact commands in API-03a,b,c,d logs | Pass (24) | Qwen 1; provider incl. Gemini 6; applications 14 incl. API-21 and API-26; current-database negative import rollback and restart + removed provider 3. No live credentials. |
| API-04a–e | macOS isolated DB, Vitest; commands in API-04a,b,c,d,e logs | Pass on corrected fixtures | 04a,d real dsh + scripted DeepSeek: 2 each incl. hold A through removal and C on restore. 04b 409 duplicated label from a process-wide DB, corrected with a per-suite migrated DB; 04c 12 passed including native launch, resume and tool search. 04e runtime listing and server settings 19 passed. |
| API-04f–h | AC-002/006, UC-003/008, REQ-003/017; native SDK, REST, GraphQL, WS, persisted replay. API-04f.log, API-04g.log, API-04h.log | **Fail – API-F01** | 04f test incorrectly waited for idle (failure status is error per TFC-01). Corrected. 04g raw 401; 04h both own and connected reproduce, compare both pairs of expected vs actual strings. |
| API-05a,b | Server gate with IMP-16 shared build, hygiene, catalog, licensing. Commands in API-05a.log and API-05b.log | Pass for subset | Production 0; tests 848/275 at unchanged baseline (IMP-20 excess 20 gone). Hygiene passes (six missing imports gone). Catalog 3657 files / 65 groups. |
| API-02/03 remainder | UC-008/009,016/017/019 | Next Round | After API-F01 check real outage/recovery, one-minute revocation, expanded marker scans and remaining owner integrations incl. MCP and GitHub. |
| API-04/05 remainder | failure stream, shared startup and runtime regression gates | Next Round | After rework rerun 04h first; team/Org, remote-delegation-two-server, conversation order, remaining web type/codegen, contract dist, cycles, deterministic server E2E on corrected source. |
| API-06 | Packaging and launch | Next Round | Fresh desktop build and IMP-14 marker retest after rework. |
| API-07 | Settings | Next Round | Both locales, keyboard, navigation, link, narrow and wide layouts and full owner UI after rework. |
| API-08 | Transport + live | Next Round | DEC-042 environment arranged, no real calls yet. After rework: Mac/Docker isolated network, real provider/tool and relay checks; absent provider keys remain open, not failures. |

## Routing Classification / Tested Builds And Environments
task_size=Large, architectural_risk=High, reviewed. Root of codex/autobyteus-779-vault-provider-discussion;
base b2d014b1be; product through 306d6d04e7; reviewed ff5de9e28c; 8d119a1758 adds DEC-042 docs only;
E2E changes through 893692109b. Logs start with actual HEAD before committing test changes, command and date.
Commands run at repository root; the abbreviated prefix in logs means
`env -i PATH="$PATH:/usr/sbin:/sbin" HOME=<empty scratch home> TMPDIR="$TMPDIR"` followed by the command
(for API-05 a bash -c wrapping that command). macOS arm64, Node 22.23.1, pnpm 10, one worker.
Only test launch credentials and synthetic keys. 04h uses an in-process studio API and a second built HTTPS node.

## Preliminary Classification — API-F01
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
| 001 | Yes | 02a,b and 03c metadata and application; no UI or full MCP inventory | Not Proven |
| 002 | Yes | 02b duplicate, 04h before line 508 actual SDK request sequence Test/Test/Test/Work/Work, no restart; final failure concerns C11, not key choice | Proven |
| 003 | Yes | 02b selected Work survives third selection and reboot; 04h follows on check. Simultaneous two-client use pending | Not Proven |
| 004 | Yes | 02b removed active key, 04d no-key restore refused; confirmation not seen | Not Proven |
| 005 | Yes | 02b off, on, off, denial; Linux and reachability pending | Not Proven |
| 006 | Yes | 02b and 04h; run works but refusal text wrong, full disk/log scan pending | **Not Proven – API-F01** |
| 007 | Yes | 02b immediate refusal after check; timer and new run pending | Not Proven |
| 008 | Yes | Forced refusals in 02b are not outage/restart recovery | Not Proven |
| 009 | Yes | 02b real loopback TLS, not LAN capture or replacement endpoint | Not Proven |
| 011 | Yes | 01 startup gate and 03d import/restart, not full old-release C7 upgrade | Not Proven |
| 013 | Yes | 02a,b synthetic script + read-only test server; real run pending | Not Proven |
| 015,016 | Yes | 01 relay units and 04e scripted CLIs not real Linux/macOS tool runs | Not Proven |
| 017,018 | No | 04e settings, 01 and 03c application regression subset; UI, MCP, GitHub and relay suites pending | Not Proven |
| 019 | Yes | 03a–c Qwen, application read/update incl. API-21/26, not complete owner matrix or UI | Not Proven |
| 020,021 | Yes | 07 not executed | Not Proven |
| 022 | No | Delivery-owned beta only, no merge or publication in validation | Not Proven |

010, 012 and 014 removed upstream. No user-only designation or accepted risk.

## Validation Confidence Scorecard
| Category | Repository | Final | Support and gap; next proof |
|---|---:|---:|---|
| Requirements and AC | 45% | 45% | 02–04 key selection; C11 failed, most full criteria open; rerun plus 06–08 |
| Changed boundaries | 75% | 75% | Built HTTP, actual native and dsh callers; finish stream, web and package |
| Integration realism | 75% | 75% | Two nodes and SDK; scripted upstream; run live tools |
| Environment, identity and fixtures | 65% | 65% | Isolated Mac, real sharing grants; gated homes, LAN and Linux pending |
| Failure and recovery | 50% | 50% | Refusal reproduced, Continue works; fix message and test outage |
| User surface | 25% | 25% | 01 indirect only; fresh desktop and interactive checks needed |
| Durable coverage | 50% | 50% | 04h red regression and 05 repaired gates; gated fixtures and stale browser probes unverified |

Mean 385/7 = **55%** both times. Below 95%, several below 90%, a critical failure.

## Broader Validation Decision / Desktop Application Validation
**Required**, after failure-origin review and rework. No broader runs yet. Fresh clone with frozen release build sequence,
isolated desktop launch and Settings on phone and desktop (06/07) to catch missing build assets and layout issues;
isolated LAN/Docker plus DEC-042 (08) for transport and real tool calls. No release or signing attempted.
## Persisted-Data Transition Checks / Compatibility
03d import, restart and removed provider; 02b saved node choice, 04h replay. Not a substitute for C7 Default labels,
mode, region, serving settings and rollback from a release-shaped database. C8 folder is retired, not a second read path.
No compatibility layer added. Root folder instructions obsolete, not a basis for live tests.
## Dependencies Mocked Or Emulated / Temporary Methods And Cleanup
Scripted Qwen and Anthropic HTTP and DeepSeek endpoint, CLI fixtures in 04e: deterministic choice, refusal and routing,
not external billing or tool execution. Suite teardowns closed WS and nodes, removed owned runtime roots and synthetic
access files. Scratch diagnostic directory retained with non-live HOME caches and full local logs at paths in evidence,
excerpts committed. No real access file copied, Docker or desktop started, or provisioning node modified.
Pre-existing untracked SDK and Brief Studio dist folders left alone.
## Durable Coverage Changed In The Codebase
Exact path manifest below: A added, M updated, D removed; diff `git diff 8d119a1758..893692109b`.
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
## Latest Authoritative Result
**Fail**, API-REV-001, API-F01. Not proven: AC-001,003–009,011,013,015–022 as above. No evidence exception
requested; DEC-042 provisioned the live setup. Focused failure-origin review by /code_reviewer, not successful-test review.

## Round 2 in progress — c4731c8965
Prior result API-REV-001. Evidence below supersedes round 1 only as rerun.

**04h-r2** (API-04h-r2.log, same command as 04h, macOS Node 22, IMP-27 dist): 2 passed without test changes. API-F01 original raw text resolved, application extensions not yet proven.

**04i–m**: API-04i.log owner WS ERROR and TURN_FAILED both passed; API-04j.log first application 401 passed. 04k/l missing launch initially exercises only requireRunnable, not a run (04k/l logs, page routes redacted). 04m.log 4 passed with removal after attach, first and subsequent failures, Continue, binding lastErrorMessage and reopen on agent and member. Reuse 25–27 probes for Codex activation/refused restore paths.

**02c** API-02c.log: AC-006/007/008 built Studio native to SDK loopback. Three remote calls (warm, down, recovered), cold restart failure and ACCESS_KEY_REFUSED after 60.1s, no fallback, marker-free logs/DB/workspace. **04n** API-04n.log: 85 passed, 3 integration files plus web boundary, warnings for duplicate imports/Vue inject and absent scratch memory; no failures.

**05c,d**: 05c new test diagnostics (unknown GraphQL results), 05d typed without baseline change and regenerated schema matches. No new server diagnostics.

**05e,f**: initial preflight failed at first GraphQL request, before any provider operation. Giving the child
Vitest process the synthetic test node's launch owner for its loopback port alone makes the no-key preflight pass.
**Interim gate:** 04h and app recovery green, but AC-013/015/016 and UI unproven, confidence below 90%.
Broader proof required (API-06/07/08); start with repository-resident live and browser probes while closing 05.

**08a,b**: DEC-042, isolated access file only, 08a OpenAI live server harness preflight and pong 2 passed, 08b DeepSeek Flash direct TypeScript 1 passed. No tool or relay proof implied. See API-08a,b logs.

**API-08c–f — AC-015 / Claude paid tool: Not Tested (usage quota), evidence decision requested.**
08c deterministic fresh-node auth query: four API-key choices have NO_KEY_IN_USE. 08d–f with
DEC-042, isolated HOME, no Claude login, real Haiku and throwaway workspace. 08d reached an error,
08e HTTP 400, 08f identified the refusal: “You have reached your specified API usage limits”.
Actual test invocations red, no successful tool call, not proof of product failure. No more Claude calls on
this allocation. 04m covers synthetic refusals; IMP-16 covers relay; neither proves a real tool finished.
Options: provision another test allocation via Solution Designer, schedule recheck after quota reset, or
accept unverified risk for Claude only. Evidence files API-08c.log to API-08f.log. Other runtimes still to check.
