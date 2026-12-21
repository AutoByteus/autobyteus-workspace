# API/E2E Execution Coverage Report — autobyteus-779 part 2
## Round
**Round 7 Pass for beta scope — 96% (API-REV-007).** DR-001 integration through d700965e0d,
IR-007 / CRR-011. Prior API-REV-006 Pass 96%; CRR-010 test review passed. No durable test
delta under API/E2E ownership. task_size=Large, architectural_risk=High. Request proportional
review of the reuse decision; this is not release approval.
First validation CRR-002/API-REV-001 failed at API-F01, now resolved. Base merged in IR-005. See api-e2e-coverage-investigation.md,
api-e2e-test-progress.md and api-e2e-revision-record.md. Commands in the first line of each evidence/api-e2e/API-*.log;
reused IMP evidence is one directory up. A pass of a targeted subset never counts a gated skip.

## Cases
| ID | Command / evidence | Result | Observation |
|---|---|---|---|
| API-01r7 | API-01r7.log, ../IMP-39-merge-emit.log | Pass, comparison | Four shared paths. No change to 91 API-owned test/support paths or execution inputs; identical JS for all three shared relay modules. See Round 7. |
| API-01r7 Reused | ../IMP-40-relay.log, ../IMP-41-architecture.log, ../IMP-42-types.log, ../IMP-43-integrated-gates.log | Pass | 96 + 174 unit, 35 loopback integration, 56 architecture. Both type gates at current baseline, integrated gates passed. No new API suite execution. |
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
| API-08h,h2,h3,h4 | Logs by ID | Fail round 2, resolved by 08h-r3 | Grok catalog OK, creation refused. 08h4 ACP trace below. |
| API-08i | API-08i.log | Not Tested | Antigravity tool turn Mac/Linux and real relayed run, Google 429. DEC-044 beta exception; FU-008, no retry. |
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
| API-02e | API-02e.log | Pass | C8 cold test client: sharing off, revoked, stopped; each names host and reason. Built test instance reports address and NOT_REACHABLE. |
| API-03e | API-03e.log | Pass | 17 released-format rows. Failed write, recovery, label Default, restart, original values and facts. |
| API-03f,g | API-03f.log, API-03g.log | Fail round 3, resolved by 03f-r4 | 3 old cases pass. New next-use test fails. Diagnostic distinguishes saved config from active MCP process. |
| API-04p | API-04p.log, API-04p-assertions.log | Pass (simulation) | Real C1 Antigravity route, host and paired loopback relay. No upstream on 403 RELAY_KEY_NOT_SET then key at fake provider only from relay. No AGY CLI turn. |
| API-04q | API-04q.log | Pass 7 selected, 63 filtered | Two built nodes, scripted CLI. RC-01..07 canary setup, refusal, pairing, standalone, Team, Org. Not RC-20 full unrelated traffic. |
| API-04r | API-04r.log | Pass | SR-034 diagnostic on same run is the key problem until a good lookup. Another run unaffected. |
| API-05i,j | API-05i.log, API-05j.log | Pass | After 957a5431e0 web 0 production, 85 tests/35 files at baseline. Server 0 production, 845/274 baseline, catalog and hygiene green. |
| API-06a,b | API-06a.log, API-06b.log | Pass | Fresh macOS arm64 unsigned DMG+zip, Prisma, terminal including spawn, marker 4 passed; resolves IMP-14. |
| API-06c,d | Logs by ID | Pass via deep link | 06c sidebar action timeout. 06d packaged CDP from #/chat to Settings via URL, shared label/no editor then local input. Both controls and cleanup verified. |
| API-07b | API-07b.log, API-07b.json and 07b PNGs | Pass | EN and zh-CN, Chrome 360×640, 390×844, 1512×859. 116 menu and detail measurements; 12 writes. Grant create, hide, revoke. |
| API-07c–f | Logs by ID, 07f PNGs | Pass UI/storage after probe fixes | Application, MCP, GitHub stub, login token display only, custom provider; unreadable restart. Not proof of new MCP use (03f). |
| API-07g | API-07g.log and PNG | Pass | Seven 422 reasons, distinct feedback, source stays own; valid grant then connected read-only UI. |
| API-07h,i | API-07h.log, API-07i.log | Pass after test fix | 163/164 before stale frame selector correction, 13/13 focused after. No product edits. |
| API-07j | API-07j.log | Pass | Model Routing MRP-01..07 two nodes. 29 markers, 329 replies, 205 files, 0 hits. |
| API-05 broad suite | TESTING.md:208 and investigation addendum | Not run, bounded | No full unrelated E2E or unselected remote audit claimed. No all-client bootstrap replacement. |
| API-08 dependent gates | Live-only CLI, computer, mobile, delegated and private-repository tests | Not Tested | No additional Claude/GitHub/AGY, personal sign-ins or private repo. 08i excluded by DEC-044 for beta. |
| API-08 other providers | DEC-042 missing keys | Not Tested | No live Mistral, Qwen, MiniMax, LM Studio, Serper or Vertex Search; no implicit substitutions. |
| API-03f-r4 | API-03f-build.log, API-03f-r4.log | Pass | First rerun, unchanged test blob. Fresh dist, 4/4. The next gateway use sees the new primary and unchanged sibling before restart. |
| API-03g-r4 / 03h | API-03g-r4.log | Pass | One selected diagnostic, three filtered. New value in all four samples. MCP configure on connected client: no markers in response, one new process on next use. |
| API-04s | API-04s.log | Pass | 5/5 session cleanup incl. gateway and delegated idle, scripted CLI. Not an 08i substitute. |
| API-05k | API-05k.log | Pass | Server 0 production; test counts back at baseline. Catalog and artifact checks pass. |
| API-01r5 | Reuse ../IMP-30-launch.log, ../IMP-31-proxy-web.log, API-04p.log and API-08j.log | Pass, synthetic only | Provider relays 21, relayed launch shapes 14, proxy host 17, peer relay 13, provider integration 5. See 04p for the exact Antigravity no-key case and 08j for all four no-key choices. |
| IR-006 reuse | ../IMP-35-mcp-ts.log, ../IMP-36-mcp-server.log | Pass, bounded | Late connect, scopes, failed save and in-flight call. Four gated integrations skipped. |
| API-09a–c | API-09abc.log, API-09abc2.log, API-09abc2-assertions.log | Pass 4/4 after setup correction | TR-001 three sign-in saves; TR-002 distinct node/run relay passes; TR-003 five private homes plus RR-09 READY twice. No provider traffic. |
| API-09d,g | API-09d.log, API-09g.log | Pass after staging installer | Server production 0, test baseline 845/274. Catalog 3665. Hygiene flagged new untracked import, passed after git add. |
| API-09e | API-09e.log | Pass | Web production 0, cross-package 0, test baseline 85/35. |
| API-09f | API-09f.log | Pass | TR-004 header audit and private HOME recipe (synthetic grant only); node --check and both gated relative imports. |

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

Round 4: SR-036 (73b7a9d293, d6089a39b2), ARCH-REV-008, IR-006 31c37f4ffa / 2fff2fe560,
CRR-008 17e68a5119. Same host, one worker, separate temporary HOME without a live selector,
synthetic STDIO values only. See Round 4 below for rerun and scope of reuse.

## Historical classification — API-F03 (resolved via SR-036, IR-006 and 03f-r4) — AC-019, UC-019, REQ-019 / C12 and C13 — next MCP use still gets the old secret

**Preliminary Local Fix, Implementation Engineer, subject to focused failure-origin review.**
This is a user-visible failure, not a general request to change MCP. After setting the new
secret in Others, even a new client of this node's MCP gateway uses the previous value.
The owner could still be making requests as the previous account, or have a tool that
continues to fail after replacing an expired value. No real service or credential used here.

Reproduce from repository root on the reviewed server build (58b7928b5c, IMP-29; tests dd3105ac9e)
with the existing STDIO fixture and Vitest test runtime. No paid gate, test address or sign-in.
API-03f.log, test lines 206–233, assertion at 232:

```sh
env -i HOME="$(mktemp -d)" PATH="$PATH:/usr/sbin:/sbin" TMPDIR="$TMPDIR" \
  pnpm -C autobyteus-server-ts exec vitest run --no-watch --maxWorkers=1 \
  tests/e2e/tool-management/mcp-secrets-in-vault.e2e.test.ts
```

- Configure and discover a two-field STDIO server through GraphQL and read the pair
  through /mcp/gateway. Close the client. PUT /rest/vault/others with kind mcp-server,
  ownerId paired and field env:SERVICE_PASSWORD returns 200, with both labels and no
  marker. Another client connects, lists tools and calls the real gateway again.
  Expected [replacement, sibling]; observed [original, sibling]. Original three E2Es pass.
- API-03g.log: distinct client names with the same test node. Reference in mcps.json
  changed for the primary field only. Immediate, after two seconds, even after explicit
  discoverAndRegisterMcpServerTools: old. After node restart: new. Sibling unchanged
  every time. Diagnostic exit 0 means observations completed, not an AC pass. Temporary
  copy removed from tests, script retained in scratch as 03g.ts. 07f confirms successful
  browser save and storage separately; it never established next-use behavior.
- Read path to review: autobyteus-server-ts/src/key-vault/other-secrets.ts:122–128 →
  mcp-server-management/services/mcp-config-service.ts:238–288. replaceSecret says
  next **connection**. saveDraft updates config but only unregisters a disabled server.
  mcp-gateway/mcp-gateway-tool-executor.ts:7,35 uses mcp-gateway/default for every client;
  autobyteus-ts/src/tools/mcp/server/proxy.ts:21 → server-instance-manager.ts:34–51
  returns a managed instance for that agent/server before consulting the new config.
  This looks like retained downstream process state, not a failed save. Fresh gateway
  client does not guarantee a fresh STDIO process. C12 explicitly left timing unvalidated.
  AC-019 says next **use**. If meeting that requires a lifecycle decision outside DS-008,
  review as Design Impact; do not silently substitute “after node restart” for the AC.
- First recheck: unchanged 03f. Then check lifecycle of active versus new clients,
  independent server/field, storage and marker scan. API-F01 and API-F02 stay resolved.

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
| 001 | Yes | 07b,07f application, MCP, provider and denied read after missing test root key; marker checks, PNGs; 03c locked vault | Proven |
| 002 | Yes | 02b duplicate, 04h-r2 + i SDK sequence Test/Test/Test/Work/Work, no restart | Proven |
| 003 | Yes | 02b pinned choice across reboot; 02d concurrent A follows Three while B retains Two | Proven |
| 004 | Yes | 07a confirmed removal with no fallback, 02b removed active key, 04d no-key restore, 04m missing-key run | Proven |
| 005 | Yes | 02b Mac, 02d Linux default off, no-other-computers reason, on with grants, incomplete and both refused when off | Proven |
| 006 | Yes | 02c real run and marker scans on client, 04i owner stream/replay, 04m isolation; 07g seven distinct errors | Proven |
| 007 | Yes | 02b grants/refused writes, 02c revoked and denied after 60.1s, 07b one-click create then hide/revoke, 07g fresh connection | Proven |
| 008 | Yes | 02c success when offline and warm, restart, VAULT_NOT_REACHABLE, recover, decoy never used | Proven |
| 009 | Yes | 02d two network namespaces on private IPv4 LAN, TLS byte capture; 02b invalidated grant. Not physical Wi-Fi or public TLS | Proven |
| 011 | Yes | 03e 17 synthetic released-format keys; failed insertion leaves originals readable. Retry then restart; IMP-11 resolver | Proven |
| 013 | Yes | 02a,b fixed source, save denied; 02e cold address failures, 08a,b real server and core, 08g2 actual test instance, 06d packaged synthetic | Proven |
| 015 Grok | Yes | 08h-r3 Mac 2.0.25, 08m3 Linux 1.0.106 actual turns, 08j/m2 reasons. 08k instructions + MCP + answer both lines, synthetic relay | Proven |
| 015 Codex | Yes | 08g2 tool receipt Mac, 08j no-key reason, Linux 08n/n2 | Proven |
| 015 Claude | Yes | 08c–f Not Tested quota; Mac and Linux real turn deferred FU-006 | Accepted Unverified Risk — DEC-043 beta only |
| 015 no key, 016 synthetic proxy and relay | Yes | 08j all four no-key reasons without sign-in fallback; IMP-30/31, 04p 403 RELAY_KEY_NOT_SET with zero upstream calls, then one with relay key only | Proven |
| 015 Antigravity live tool | Yes | 08i Not Tested — Google 429. Mac and Linux tool completion deferred to FU-008 | Accepted Unverified Risk — DEC-044 beta only |
| 016 live relayed Antigravity | Yes | 08i Not Tested — same quota, no real relayed run. 04p is not a CLI turn. FU-008 | Accepted Unverified Risk — DEC-044 beta only |
| 017,018 | No | 07f seeded login, no field. IMP-31 relay, MCP and synthetic GitHub integrations, 03c applications, 03f original cases and 04o (live exception below) | Proven |
| 018 live GitHub | No | 08o Not Tested: rejected token. Real API/git and removal/stop deferred FU-007 (founder will check personally) | Accepted Unverified Risk — DEC-045 |
| 019 | Yes | 03c application, 07f four owners UI/storage incl. refusals. 03f-r4 + 03g-r4/03h: Others and MCP saves take effect on next gateway use. IMP-35/36: native existing vs new, sibling and interrupt | Proven |
| 020,021 | Yes | 07a,b all menu destinations, two languages, scroll offsets and emulated keyboard shrink; 07g–j interaction and Nuxt. IMP-03,04,07,08,31 complementary cases | Proven |
| 022 | No | Delivery-owned beta only, no merge or publication in validation | Not Proven |

010, 012 and 014 removed upstream. Delivery owns 022. DEC-043/044/045 do not turn untested journeys into passes.

## Validation Confidence Scorecard
| Category | Repository | Final | Support and gap; next proof |
|---|---:|---:|---|
| Requirements and AC | 86% | 97% | AC-019 verified unchanged; all in-scope critical behaviors directly exercised, including no-key paths. Real UI and network proof needed beyond repository. Delivery still owns release. |
| Changed boundaries | 88% | 96% | Actual gateway, API, WS, storage, renderer and packaged identities. Targeted external runtimes, not every optional integration. |
| Integration realism | 87% | 95% | Mac and Linux Grok/Codex tool receipts and paired hosts complement deterministic refusal tests. Loopback and container networks, not physical LAN hosts. |
| Environment, identity and fixtures | 81% | 95% | Mac build, Linux containers, fixed test identity and signed-out tool runs; no physical second host. |
| Failure and recovery | 94% | 96% | Upgrade retry, cold loss and recovery, failed save, startup race, interrupted call and next use. Not every transport during external outage. |
| User surface | 63% | 95% | Actual packaged renderer, localized Chrome navigation and writes. Keyboard by resize only, not hardware. |
| Durable coverage | 94% | 95% | Unchanged red-to-green regression, both save surfaces in integration, lifecycle and cleanup tests. Some traffic and layout probes are temporary. |

Equal weights. Repository 593/7 = **85%** rounded. Broader 669/7 = **96%** rounded.
Only accepted unverified risks DEC-043, DEC-044 and DEC-045 excluded. Change from 93% reflects the
approved scope, not additional successful live runs. Minimum final category 95%. No critical
acceptance gap outside those exceptions; release execution is separately gated.

## Broader Validation Decision / Desktop Application Validation
**Required, completed for beta scope.** Repository tests alone cannot establish packaged Electron
lifecycle, mobile layout, network and actual provider tool use. See 02d, 06, 07 and 08 for isolated
network, desktop, browser and live evidence. No external allocation retried. The three accepted
gaps remain visible in Cases and Acceptance-Criteria Proof. No publishing or final release check.

## Persisted-Data Transition Checks / Compatibility
03e adds a pre-label row fixture to 03d import, 02b pinned choice and 04h replay. See Round 3.
No legacy dual-read path. 03f-r4 proves a restart is no longer needed; 03g-r4 also verifies the value after restart.
C8 replaces the folder. TESTING.md updated in 4f47aebf99, AGENTS.md separately in 7bbce1e8f0. Isolated-app sync belongs to delivery.
## Dependencies Mocked Or Emulated / Temporary Methods And Cleanup
Scripted Qwen and Anthropic HTTP and DeepSeek endpoint, CLI fixtures in 04e: deterministic choice, refusal and routing,
not external billing or tool execution. Suite teardowns closed WS and nodes, removed owned runtime roots and synthetic
access files. Scratch diagnostic directory retained with non-live HOME caches and full local logs at paths in evidence,
excerpts committed. Round 2 copied only the authorized 0600 DEC-042 access file without reading its contents; that copy
was unlinked. Owned live harness and per-test roots removed. Browser probe reported cleanup. API-08h4
temporary observer deleted. One AGY prompt, five internal retry log entries; terminated only the isolated agy
identified by open files under its unique test root. Rounds 1–2: no Docker or packaged desktop started; no change to
provisioning node, real CLI homes or old vault.
Pre-existing untracked SDK and Brief Studio dist folders left alone.
## Durable Coverage Changed In The Codebase
Round 7: **none**. CRR-010 reviewed the cumulative paths below. The new implementation-owned
provider-relays unit assertions are covered by CRR-011 and IMP-40. No API/E2E path was altered.
Round 6: 4f47aebf99 (TR-001–004). 31 test/support paths plus the project testing instructions.
Cumulative: 91 distinct test/support paths (9 added, 81 updated, 1 removed). Only the following
delta needs re-review:
```text
M	TESTING.md
M	autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-claude-background-task.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/helpers/live-test-home.ts
M	autobyteus-server-ts/tests/e2e/mcp/mcp-github-remote-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/model-routing/blocked-router-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/projects/collaboration/delegated-run-outlives-delegator-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-prompt-caching-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-resume.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-claude-5-5-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-native-tool-search.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/background-tasks/autobyteus-background-task-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-effort-only-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/compaction/autobyteus-compaction-cache-reuse-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/compaction/autobyteus-compaction-token-reading-live.e2e.test.ts
M	autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/deepseek-harness-collaboration-live.e2e.test.ts
M	autobyteus-server-ts/tests/helpers/live-claude-home.ts
M	autobyteus-server-ts/tests/integration/agent-execution/claude-runtime/claude-agent-run-backend-factory.integration.test.ts
M	autobyteus-server-ts/tests/integration/agent-execution/claude-runtime/claude-session-manager.integration.test.ts
M	autobyteus-server-ts/tests/integration/runtime-management/claude/client/claude-sdk-client.integration.test.ts
M	autobyteus-ts/tests/integration/agent/failed-call-keeps-input-live.test.ts
M	autobyteus-ts/tests/integration/agent/native-tool-search-live.test.ts
M	autobyteus-ts/tests/integration/agent/openai-read-file-strict-live.test.ts
M	autobyteus-web/tests/e2e/llm-providers/model-list-journeys-probe.mjs
M	autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs
A	test-support/test-vault/install-test-vault-access.d.mts
A	test-support/test-vault/install-test-vault-access.mjs
```

Round 4: M autobyteus-server-ts/tests/e2e/runtime/mcp-and-tool-lists/mcp-run-session-cleanup.e2e.test.ts
(988b5fd221, scope import only). No re-export or baseline edit. Proportional test review requested in round 5.
Round 3: M autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts
(cc3b9c8399); M autobyteus-web/components/settings/__tests__/agent-packages/AgentPackagesManager.spec.ts
(957a5431e0); M autobyteus-server-ts/tests/e2e/tool-management/mcp-secrets-in-vault.e2e.test.ts
(dd3105ac9e, red in round 3; green unchanged in round 4).

Round 1 exact path manifest below: A added, M updated, D removed; diff `git diff 8d119a1758..893692109b`.
02 covers node-access and helper key-vault; 03 provider/Qwen, migration and application; 04 runtime/settings and
test-keyrings. Live-only fixtures, harness and invocation comments are preparation for 08, not executed coverage;
web probes recorded under 07. C8 removes editable folder mode, so test-vault-editing was deleted and test-vault-selection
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
probe was adapted but not run until 07j. The browser case that ran in round 2 was provider-api-key-save. 05g predates the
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

## Round 3 — CRR-006 merge intersection and outstanding first executions
- API-F02 disposition: CR-006 PRE-001, 882 already on personal. Merge 08450c177b (bea9be9978 +
  02ef7b30b0 including 7d95038b99) then 58b7928b5c; implementation evidence bfd99794a4, reviewed
  3a2186ba07. No design change from SR-035 ARCH-REV-007. Earlier result remains historical.
- Reuse evidence/IMP-29-merge.log for reviewed build, IMP-30-launch.log for 518 targeted units,
  IMP-31-proxy-web.log for 69 proxy and MCP cases plus 11 web, IMP-32-type.log web only and
  IMP-33-gates.log for unchanged contract dist, generated schema, licensing and cycles. These exercise
  the merged production code. The subsequent test-only changes are listed above; 05i,j refresh the affected gates.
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

### Additional probes and cleanup
Run scratch: /private/tmp/kv779-HFAiPL. The commands in API-*.log used temporary scripts at that
path. No production edit, new compatibility flag, secret value or lasting app setup. Logs are excerpts.
- 02e ran testSharedVaultTarget and SharedVaultClient with a fixture grant and matched host and
  reason on each cold refusal. 03e used the same encrypted row format and schema as 02ef7b30b0
  (no change to secret-vault-crypto.ts or Prisma schema), on a generated database with the label
  index and its ledger entry absent. A trigger refused the first index INSERT: FAILED/attempt 1,
  no index, settings intact, all 17 synthetic values still decrypt. The next boot after removing
  the trigger succeeded (attempt 2), and another boot did not rerun. Original row bytes compared;
  Qwen base, Vertex serving config and Claude mode checked. Not a real production DB or a beta update.
- 04p: temporary variant generated by peer.py from provider-relay-peer.integration.test.ts; single
  case in place of its test bodies, not the existing 13 cases. Relayed node throws on local vault read.
  C1 gemini/apiKey for antigravity_cli, keyId null. Missing on relay: 403, RELAY_KEY_NOT_SET,
  "The relay node has no Google AI Studio API key.", zero calls. Supplied on relay: upstream sees
  its marker once. No log leak. Removed temporary test. 04r exercises built RunKeys in memory;
  after refusal, TOOL_ERROR on A displays key feedback until next lookup; B keeps its diagnostic.
- 06a,b at 5b43008aa2 (same product as IR-005), fresh frozen macOS build in detached shallow
  clone; official workflow checks (release-desktop.yml:194–201,205–225). 06c navigation locator
  did not work; no claim for that action. 06d used the same worktree package twice with a fresh
  auto-created data root each time. Launcher start --from-worktree, attach with playwright-core,
  open #/settings?section=vault&provider=ANTHROPIC, assert shared read-only Test then own empty
  form with selector absent. No real CLI login. Stopped by exact IDs; ports closed, roots and records
  deleted. Checked both private registries empty. Disposed the 15 GB build clone and scratch Docker
  source and exported package after checks; kept evidence and temporary probe scripts.
- 07b–g: scratch derivatives of provider-api-key-save-probe.mjs (matrix.mjs, archived variants
  07c.mjs–07g.mjs) talking to test-owned built nodes. 07b geometry measurements are in API-07b.json,
  not a claim of pixel matching. Max horizontal overflow zero, at most one actual vertical scroll area;
  white panel at y=48 touching bar on phone, y=0 wide. Provider bar Back and browser Back, list
  offsets 263 and 35 restored, four focused fields still visible at 280 CSS px less height. Both
  locales. No physical keyboard, Tailscale, native Linux or Windows run. Reuse IMP-03,04,07,08 for
  adjacent control, navigation and intermediate width checks, not as the merged layout proof.
- 07c used connectIntegration without importing a skill; 07d used connectGitHub but selected a
  category heading rather than the Login token button. 07e's generic "marker in response" was
  thrown scanning page.content() after simulated rejection, not parsing a response. 07f verifies
  only the one masked unsaved password field holds that draft; checks remaining markup, visible
  text, REST/GraphQL replies and full markup after save. Rejected token leaves login intact;
  rejected loopback custom key leaves old encrypted value. Valid replacements change them. Synthetic
  GitHub /user only via in-memory fetch stub, external fetch refused, no live retry. Two application
  fields including Not set, two STDIO fields, seeded Claude login with no input. Reverse check on
  stopped fixture DB sees nine stored rows; quarantine own fixture root key, restart, observe reason.
  07g connects via real UI after all C13 refusals; old-version guidance in no-answer text per
  solution-revision-record.md:141. 07h removed ancestor no longer required by AC-021; 07i now anchors
  the same-area assertions on the package label and control. 07j is the actual repository probe.
- 08o GitHub was rejected before the runtime could execute the tool. No more live GitHub, Claude or
  Antigravity attempts. Supplemental live-only variants (private GitHub, real Claude setup incl. model
  list/mobile, computer and delegated workloads, login-token-specific cases) not executed without
  those allocations or logins. Passing targeted cases never count these as passing. Next Round: 03f
  first, then affected callers and any additional contract checks prompted by disposition. DEC-044
  remains with Solution Designer and does not change the failure route.

**Round 3 result (superseded): Fail.** Request focused failure-origin review for API-F03 only. No successful test-code
review, delivery or release handoff. Evidence folder: evidence/api-e2e/ (case IDs above).

## Round 4 — CRR-008, SR-036: API-F03 resolved
- CRR-007 classified CR-007 as Design Impact. C12 now specifies that a committed save closes that
  server in the shared gateway scope. A call in progress can fail. A running native agent keeps its
  own instance. A failed save must not close either. AC-019 still requires next use, not node restart.
- First recheck: API-03f-build.log records the build, bootstrap, both dist call sites and identical
  test blobs (red dd3105ac9e vs 17e68a5119). Compare API-03f.log with API-03f-r4.log: 3/4 → 4/4.
  Real built HTTPS server and STDIO child; no change to assertions, order or fixture.
- API-03g-r4.log: same two-field reference comparison and separate gateway clients as API-03g.log.
  Previously only a restart worked. Now immediate, 2 s later, rediscovery and restart each return
  the new primary plus unchanged sibling. In 03h the same connected client reads before and after
  configureMcpServer. The mutation sets a new primary, omits the second value and sets a plain fixture
  start-log path. No secret markers in the reply, no start at save and one start for both next reads.
  Temporary diagnostic (local /private/tmp/kv779-HFAiPL/03g-r4.ts, removed from discovery) because
  the permanent next-use regression and IR-006 integration cases already protect both save paths.
- API-04s.log: actual studio, WebSocket and child PID lifecycle, linked_skills scripted CLI. Terminate,
  delete, immediate wake with fresh process, unaffected second run and gateway, delegated 60 s idle grace.
  Test teardown closed sockets, server and managed scope; cleanup root gone. Commands in log headers.
- Reuse IMP-35 (105 unit, 32 integration) and IMP-36 (209 unit, 43 integration, four gated skips):
  sibling server, held vs new native scopes, failed write vs committed interrupt and recovery, discarded
  late connection. These check behaviors a post-save read alone cannot establish. IMP-37 web and
  IMP-38 licensing/cycles remain applicable. API-05k.log supersedes IMP-37 server excess after 988b5fd221:
  0 production; test compiler still emits 845 diagnostics in 274 files, equal to baseline. No baseline edit.
  Catalog 3665, hygiene pass. No client or packaging delta; reuse 06 and 07, notably 07f for UI/storage.
- No live or provisioned credentials used this round. No independent planned checks left. API-08i
  remains Not Tested: Google 429 prevented completion. 04p shows relay selection and negative handling
  but cannot establish successful real Antigravity tool execution on macOS/Linux or via a peer.
  DEC-043 and DEC-045 remain accepted gaps, not successful turns. No further attempts on those allocations.

**Round 4 result (superseded): Blocked, waiting for DEC-044 already requested.** Resume on the Solution Designer's decision:
run 08i in the approved environment or record an explicit risk acceptance and its scope, then reassess.
No handoff now. On pass, request proportional review of all durable test changes. No delivery or release.

## Round 5 — DEC-044 decision, no new live execution
- Founder decision 2026-12-21, recorded by Solution Designer at bccc8056cf. No change to behavior
  or test inputs. Compared the retained API-04p probe generator to the unchanged peer fixture and
  the result excerpt to its full log. API-04p-assertions.log preserves the generator, not another run.
  The relayed node throws on local vault lookup. The real credential host chooses gemini/apiKey for
  antigravity_cli, with no local key ID. The relay's missing key gives HTTP 403 RELAY_KEY_NOT_SET,
  "The relay node has no Google AI Studio API key.", before the synthetic upstream sees any request.
  Then only the relay gets a synthetic key; exactly one request reaches the stub, 200, with its marker.
  Activity and captured console exclude secrets and the pass. API-08j separately proves no-key reasons
  on a fresh node. IMP-30/31 complement these checks, not evidence of a finished Antigravity turn.
- Delivery exceptions: 08c–f Claude tool Mac/Linux (DEC-043, FU-006 after quota reset); 08i
  Antigravity Mac/Linux tool and real relayed run (DEC-044, FU-008 on founder's node with quota);
  08o GitHub real connect/git/API and removal/stop (DEC-045, FU-007 now with founder per 0dfae4e950).
  All Not Tested. FU-006 and FU-008 required before stable release. Do not retry on these allocations.
- Reconciled the manifest above against 893692109b, 4aed9e40e5, cf2bda28d2, 08865b1917,
  cc3b9c8399, 957a5431e0, dd3105ac9e and 988b5fd221: 80 distinct paths (7 added, 72 modified,
  1 deleted). No test or product changes since round 4. No open API-F01/F02/F03.
- **Round 5 Pass for beta scope, 96%.** Requested proportional review of cumulative durable tests. Evidence:
  evidence/api-e2e/ and referenced IMP logs one level up. This is not a release approval.

## Round 6 — Test review CRR-009, local corrections only
The reviewer retained the prior results. Scope: gates not executed in the previous rounds.
No product change, new base merge, real provider call, CLI session, computer workload, user
profile, production grant or new browser journey. No finished product cases rerun.

API-09abc2 used one worker, clean scratch HOME and built server on macOS, with startSharingFixture
serving one invented Anthropic marker on a private HTTPS port. The first collection (09abc)
never reached a case: Vitest could not resolve the package alias from a JS module. Shared the
installer under test-support using explicit built imports for both Node and Vitest. Commands in
the logs; retained the assertions because these are temporary setup probes, not alternate
implementations of the gated journeys. Removed the probe from test discovery before typechecking.

- TR-001: 09a used the gated suite's GraphQL save function, api-key then sign-in three times.
  Studio accepted each update. Checked both the environment value and runtimeAuthChoice.
  CPC-E2E-004..006 titles, recorded mode and settings now agree. No model or cache behavior claimed.
- TR-002: 09b started the real live Claude home and standalone credential proxy. The process relay
  serves discovery; the direct SDK stream requests a run grant and releases it on failure/close.
  Used the suite's openLiveSession, stopping inside the SDK query substitute before CLI execution.
  The two spawn environments had the same loopback endpoint, different passes and no provider
  marker. prepareRunProviderRelay obtained the shared key ID. Checked explicit relay injection at
  the session manager and backend factory structurally, not a live conversation. Home and process
  relay restored on teardown. The explicit executable choice is now set after stripping inherited
  Claude session variables, so the two Stop-contract candidates remain distinct.
- TR-003: 09c exercised the exact installer inputs for desktop and delegated hoisted HOME changes
  (caller path retained), nu, lambda and model-list (caller unchanged). Missing file refused, 0600
  installed, actual synthetic HTTPS resolve OK, private copy removed. No selector is a no-op;
  a symlink source was refused. RR-09 setup started a built child twice under one private HOME;
  both reads connected at the same HTTPS address. Mobile cases use the common serverAt path.
  Model-list removes its copy even with --keep. These are setup checks, not full gated scenarios.
- TR-004: 09f exercised the private-HOME snippet in TESTING.md with an invented access file and
  loopback port 9, replacing preflight with the built local grant reader (no service needed).
  Verified mode, cleanup, JS parse/import paths, and scanned TS/JS module headers for old commands.
  The migration fixture intentionally retains the historical setting. Server and web gate
  diagnostics stayed at baseline. Initial hygiene failure and clean recheck recorded above.
- FU-007: 0dfae4e950 records that the founder will personally check GitHub. All real exceptions
  remain Not Tested. No change to DEC-042 through DEC-045 or the approved release scope.

**Round 6 result: Pass for beta scope.** Confidence remains 85% repository, 96% final; the scorecard
and broader validation decision stand. This evidence resolves test setup, not the live exceptions.
TR-001–004 re-review passed in CRR-010 (270bf036a7).

## Round 7 — DR-001 integrated candidate, IR-007 / CRR-011

Applied the [recorded base refresh plan](implementation-handoff.md#ir-007-integrated-rerun-and-reuse-dr-001).
The reference is the tested branch at CRR-010 (270bf036a7), not every incoming change in isolation.
025f67cc5c added only architecture records. 08ec816f3a merged 150b52b217; 5a3af08238 finished
the overlap; b711fb347e included 6aebb86d93 (embeddings documentation). The non-ticket tree at
091fc694a7, checked by implementation, matches reviewed d700965e0d. Further base movement through
61c1561f6d is ticket documentation only; not merged here.

API-01r7: compared git path sets at each merge and the nine API test commits. No changed durable
path or suite setup. Checked all seven credential-proxy source deltas: after removing export modifiers
on type declarations and ProviderRelaySettingsError and the unused RelayReplyMarker declaration,
source matches. No consumer imports that class. IMP-39 confirms the three overlapping modules
emit identical JavaScript and all 25 outputs match current source. IMP-40 tests the actual merged
relay and availability callers, including the distinction between absent and unreadable keys and a
paired run's null local key ID. IMP-41 includes the fourth shared path, the database-open scan.
IMP-42 server 840/272 (incoming baseline shrank), web 85/35, both production 0. IMP-43 includes
strict integrated cycles, codegen, contract dist, catalog, licensing and hygiene. No new reciprocal
pair; existing group dispositions are with IR-007.

**Reuse by case (no fresh API/E2E runs):**
- API-04p: same peer fixture, C1 selector, request, forwarding and refusal behavior. Retain the
  403 RELAY_KEY_NOT_SET / zero upstream then 200 / one upstream checks. IMP-40 repeats 13 peer,
  17 host and 5 provider cases. This is not a real Antigravity run.
- API-08j: unchanged gated no-key branch, authentication setting reader and refusal reason.
  Retain all four choices, not the filtered live case. API-04e and 04o: unchanged GraphQL and
  available-runtime read path. Retain AAR-01/02 and the other inventory cases; IMP-40 exercised
  the combined status, resolver, availability and concurrency consumers.
- API-09b within 09abc2: same private-home setup, Claude discovery client, run preparation and
  pass registry. Retain distinct node and run passes at the SDK boundary, not a live tool call.
- API-04q and 03f-r4/03g-r4/04s: Org export cleanup and removal of an unused class do not
  change the team or Org launch path. Configured MCP adapter exports do not affect gateway
  replacement or run lifetime. IMP-39/40 cover those incoming module surfaces.
- Other recorded outcomes stand on their named revisions. The incoming project-index timing
  harness does not drive these journeys. No shared setup, schema, list or renderer change.
  No rerun of already proven cases, no real provider or sharing-node access. No promotion of
  Not Tested results: DEC-043/044/045 are accepted gaps for beta only. FU-006/007/008 remain;
  AC-022, integrated release checks and final base verification belong to delivery.

**Pass, 85% repository / 96% final**, over the same beta scope. Broader validation Required;
prior evidence retained, no new realism claim or score increase. No new API test code. Request
proportional review of the merge evidence delta on the Large / High route.
