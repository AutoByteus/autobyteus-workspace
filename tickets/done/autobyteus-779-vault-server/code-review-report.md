# Code Review Report: Key Vault (autobyteus-779, part 2)

## Latest Round: Implementation Review of the Merge Intersection (CRR-011, round 9)

Earlier rounds follow below. CRR-009 and CRR-010 are test-code reviews in `api-e2e-test-review-report.md`.

### Review Round Meta

- Review Entry Point: `Implementation Review`; Current Code Review Revision ID: `CRR-011`; Current Review Round: 9; Prior Round: 8 (CRR-008, Pass 10); Latest Authoritative Round: 9
- Review Scope: `Targeted Delta Review`: IR-007, the merge that resolves DR-001. Merge `08ec816f3a` (`025f67cc5c` + `150b52b217`), follow-up `5a3af08238`, documentation merge `b711fb347e` (`6aebb86d93`); handoff `81c9b3ef8f`, checks IMP-39 to IMP-43
- Design basis: SR-036, ARCH-REV-008, unchanged

### Merge Check

| Question | Evidence | Result |
| --- | --- | --- |
| Did both sides survive? | Compared every changed non-ticket file at HEAD with each side. Against `personal` only the four shared files differ; against the validated branch only those four and one changed unit test | Pass |
| Conflict in `provider-relay-access.ts` | One status type: private as in autobyteus-145, with this ticket's `unknown` state; the run grant stays exported with `keyId: string \| null`; the error keeps its code and key problem (C11). No duplicate type, no compatibility export | Pass |
| `provider-relays.ts`, `provider-relay-refusals.ts` (merged automatically) | Only exports narrowed. The dropped `RelayReplyMarker` has no use left. `VaultKeyRoute`, added by this ticket, is used only in its own file, so making it private follows the same rule | Pass |
| `application-database-opens.test.ts` | The exemption for the removed editable vault is gone, with its comment; the scan timeout of autobyteus-144 stays | Pass |
| Runtime behavior | The credential-proxy difference to the validated branch is type visibility only; one class (`ProviderRelaySettingsError`) loses its export. IMP-39: the three shared files emit identical JavaScript | Pass |
| New assertions in `provider-relays.test.ts` | A missing key is `signedOut`, an unreadable vault is `unknown`; paired runs have `keyId: null` and never ask for a local key. Both state the design, and no assertion was weakened | Pass |
| Rerun plan | Covers the shared files, their callers, the incoming scans and the gates; the reuse reasons match the diff | Pass |

### Checks

No test was run by the reviewer. IMP-40 to IMP-43 ran after the last code change and cover it: 270 units, 35 integration cases, 56 architecture cases; 0 production type errors in both gates, test counts at the baseline; no new dependency cycle.

`personal` has since moved to `61c1561f6d`. It adds only a ticket document of autobyteus-147, shares no path with this branch and merges without conflict (checked with `git merge-tree`). It needs no new code review.

### Prior Findings

CR-001 to CR-007 and TR-001 to TR-004 stay resolved; the merge touches none of their fixes.

### Latest Result (round 9)

- Review Decision: `Pass`; Score 10/10, every category 10; no open findings, no follow-ups added
- Recommended Recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)
- Residual risk: the reuse of API-04p, API-08j, API-09b and the runtime availability evidence is API/E2E's decision. The beta limits DEC-043, DEC-044 and DEC-045 are unchanged

---


## Round 8: Implementation Review (CRR-008)

Earlier rounds follow below.

### Review Round Meta

- Review Entry Point: `Implementation Review`; Current Code Review Revision ID: `CRR-008`; Current Review Round: 8; Prior Round: 7 (CRR-007, Design Impact CR-007); Latest Authoritative Round: 8
- Review Scope: `Targeted Delta Review`: source `d6089a39b2..31c37f4ffa` touches only the MCP save and instance lifetime (CR-007's area): `mcp-config-service.ts`, new `mcp-gateway/mcp-gateway-scope.ts`, `mcp-gateway-tool-executor.ts`, `autobyteus-ts` `server-instance-manager.ts` and `base-managed-mcp-server.ts`, plus tests. Handoff and checks `2fff2fe560` (IMP-34 to IMP-38).
- Design basis: SR-036 (C12 "When the owner uses a new value", DS-008), ARCH-REV-008 Pass (AR-015)

### Behavior Checked Against SR-036

| Rule | Code | Result |
| --- | --- | --- |
| After every committed save (Others and the MCP page share `saveDraft`), close only the gateway's instance of that server | `mcp-config-service.ts:278-280`: inside the write lock, after the file write and `coreConfigService.addConfig(saved)`, before obsolete vault entries are removed; a failed write returns earlier and closes nothing | Pass |
| Detach first, then close; a failed close is logged, not thrown | `server-instance-manager.ts` `closeServerInstance` and shared `closeDetachedServer` (also used by `cleanupMcpServerInstancesForAgent`) | Pass |
| Next gateway call starts the server with the new value | `McpServerProxy.callTool` looks the instance up on every call (`proxy.ts:21`), with no await before the state check, so a detached instance is not reused | Pass |
| A call in flight fails; a session that finishes connecting after close is discarded | `base-managed-mcp-server.ts:66-81`: after `createClientSession`, a `CLOSED` instance throws, keeps `CLOSED` and runs cleanup (closes the late session) | Pass |
| Native runs keep their own instances | only the scope `mcp-gateway/default` is closed | Pass |
| No new dependency cycle | scope constant in its own leaf file, imported by the executor and the config service (IMP-38: no new pair) | Pass |

Note: `McpConfigService` reads `McpServerInstanceManager.getInstance()` at the call, like its other core singletons, which it reads in its constructor (`:165-166`). Not a finding.

### Prior Findings

| ID | Status | Evidence |
| --- | --- | --- |
| CR-007 (Design Impact) | Resolved in source; API-03f rerun by API/E2E pending | SR-036 implemented; IMP-34 red then green; reviewer run below |

### Checks Run (round 8)

macOS, Node 22, isolated `HOME`, one worker, load 5.6; `autobyteus-ts` dist contains `closeServerInstance`; integration prerequisites present.

| Check | Command | Result |
| --- | --- | --- |
| `autobyteus-ts` MCP | `vitest run tests/unit/tools/mcp` | 11 files, 103 passed |
| Server MCP | `vitest run tests/integration/mcp-server-management tests/integration/mcp-gateway tests/unit/mcp-server-management tests/unit/mcp-gateway` | 14 passed, 1 skipped (gated); 100 passed, 4 skipped |
| Changed server tests | `mcp-secrets-in-vault.integration` (new: Others save, MCP page save, interrupt only on a committed save) and `mcp-gateway-routes.integration` | 2 files, 21 passed |
| Gates | reused IMP-36 to IMP-38 (build, web and repository gates, cycles) | accepted |

### For API/E2E (not a source finding)

- Server type gate +1, `tests/e2e/runtime/mcp-and-tool-lists/mcp-run-session-cleanup.e2e.test.ts:30` (TS2459): import `MCP_GATEWAY_EXECUTION_SCOPE_ID` from `../../../../src/mcp-gateway/mcp-gateway-scope.js`. Then rerun API-03f first on a rebuilt dist.

### Residual Risks (round 8)

- The close runs inside the save's write lock, so a save waits for a slow STDIO shutdown; acceptable.
- A running native run keeps the old value until it ends, by design (C12, REQ-003).

### Latest Result (round 8)

- Review Decision: `Pass`; Score 10/10, every category 10; no open source findings
- Recommended Recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)

---


## Round 7: API/E2E Failure-Origin Review (CRR-007)

Earlier rounds follow below.

### Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`; Current Code Review Revision ID: `CRR-007`; Current Review Round: 7; Review Scope: `N/A`; Prior Round: 6 (CRR-006, Pass); Latest Authoritative Round: 7
- Trigger: API-REV-003 Fail (86%), API-F03 (AC-019, UC-019, REQ-019; C12, C13); test `dd3105ac9e`, evidence `c3927930b0`; product source unchanged since `58b7928b5c`
- Reviewed: `api-e2e-execution-coverage-report.md` (Cases, API-F03, AC proof); `API-03f.log`, `API-03g.log`, `API-07f.log`; `requirements-doc.md` AC-019; `data-contract.md` C12
- Failing case: API-03f (`mcp-secrets-in-vault.e2e.test.ts:206-233`, assertion `:232`): after `PUT /rest/vault/others` (200) for `env:SERVICE_PASSWORD` of a STDIO server, a new gateway client still reads the old value; the sibling stays. API-03g: the same after 2 s and after tool rediscovery; the new value only after a node restart.
- Command: `env -i HOME="$(mktemp -d)" PATH="$PATH:/usr/sbin:/sbin" TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run --no-watch --maxWorkers=1 tests/e2e/tool-management/mcp-secrets-in-vault.e2e.test.ts`
- How established: `Read` (paths below); the failure `Reproduced` by API/E2E (03f, 03g). Not rerun here; code and evidence agree exactly.

### Cause

- The save is correct as far as it goes: `McpConfigService.replaceSecret` (`mcp-config-service.ts:238-245`) goes through the one `saveDraft` (`:248-283`): the new value to the vault, the reference in the file, `coreConfigService.addConfig(saved)`. Its comment says "The server uses it at its next connection." Nothing closes a running server instance; the same holds for an ordinary save from the MCP page (`configureMcpServer`), on the base commit too.
- The gateway never makes a next connection. Every gateway call runs under one fixed scope, `MCP_GATEWAY_EXECUTION_SCOPE_ID = "mcp-gateway/default"` (`mcp-gateway-tool-executor.ts:7,35`). `McpServerInstanceManager.getServerInstance` returns the cached instance for (scope, server) (`autobyteus-ts/src/tools/mcp/server-instance-manager.ts:34-38`) and only `cleanupMcpServerInstancesForAgent` removes it, which only a run's end calls (`agent-run-resource-manager.ts:175`, `mcp-server-cleanup-step.ts:16`). So the gateway's STDIO process, started with the old environment, lives until the node stops. Rediscovery uses a separate short instance (`managedDiscoverySession`), so it does not help.
- Agent runs behave differently: each run has its own scope, so a run that starts after the save takes the new value, while a running run keeps its process (and the old value) until it ends.
- This instance lifetime is not this ticket's code (the ticket changed only exports in `mcp-gateway-tool-executor.ts`, through autobyteus-141, and nothing in `server-instance-manager.ts`).

### Why this is not a Local Fix

- AC-019 asks that "the owner uses the new value from its next use". The approved design does not say what that means for a server that is already running: `data-contract.md` C12 ends "Not validated yet: … when a running MCP server or application takes the new value", and the implementation followed the save path's existing rule ("at its next connection").
- A fix has to choose a lifetime rule with consequences beyond this ticket: close the gateway's instance of that server on save (the next gateway call starts it with the new value), or also running agent runs' instances (a run's tool process restarts mid-run, possibly mid-call), or only new runs, and whether an ordinary MCP page save follows the same rule. The same open question exists for a running application worker after an application secret save (C12 lists it; not exercised by this failure).
- Implementation cannot pick this without a design decision.

### Finding

- **CR-007 — Design Impact:** when a saved MCP (and application) secret reaches an owner that is already running. Decision needed from the Solution Designer: (1) what "next use" in AC-019 means for the gateway's long-lived instance, for running agent runs, and for a running application; (2) the owner of the restart (for example `McpConfigService` asking `McpServerInstanceManager` to close every cached instance of that server, or only the gateway scope) and whether the MCP page's save follows the same rule. Then implementation, with API-03f as the failing reproduction. API/E2E's next-use oracle stays.

### Earlier Review Gap

- Partly. Round 1 saw the save path and the contract's "Not validated yet" line but did not compare the save comment "next connection" with AC-019 "next use", nor ask which connections never end. A reviewer could have raised it as an open question for the design.

### Latest Result (round 7)

- Decision: `Design Impact`, CR-007; recipient `/solution_designer`. No score change (failure-origin round).

---


## Round 6: Implementation Review of the Merge Intersection (CRR-006)

Earlier rounds follow below.

### Review Round Meta

- Review Entry Point: `Implementation Review`; Current Code Review Revision ID: `CRR-006`; Current Review Round: 6; Prior Round: 5 (CRR-005, prerequisite CR-006); Latest Authoritative Round: 6
- Review Scope: `Targeted Delta Review` of the post-merge intersection: merge `08450c177b` (parents `bea9be9978` + `02ef7b30b0`, which includes autobyteus-882 `7d95038b99` and 137 to 143), follow-up `58b7928b5c`, evidence `bfd99794a4` (IMP-29 to IMP-33). Incoming changes outside the intersection were reviewed in their own tickets.
- Trigger: IR-005 for PRE-001 (CRR-005 CR-006, API-F02): the prerequisite is the already merged 882 fix. Design: SR-035 / ARCH-REV-007 unchanged.

### Intersection

Merge base `b2d014b1be`. Files changed on both sides: 17 (9 source, 7 tests, `TEST-CATALOG.md`). No conflict markers remain.

| Area | Merged result | Result |
| --- | --- | --- |
| `acp-session-launcher.ts` | 882's open flow kept as is (`toolListReads.nextToolListRead`, `awaitToolListRead`, session-side `applyConfigSelection`, `session.failure`); this ticket's relay step kept: `relayAccessOfRun` → `prepareRunProviderRelay` (keeps `keyProblem` on `AgentCreationError`), refusal without a proxy only for an agent with no own sign-in | Pass |
| `acp-agent-launch-profile.ts`, Grok launch profile and capability | `AcpProviderRelay = { runtimeKind, hasOwnSignIn }`; Grok `args: agent --no-leader stdio` (882: model and effort only through session options) with this ticket's relay environment (own xAI variables removed, relay address and pass) | Pass |
| Grok usage limits (882) | read through `grokNodeRelay()`, but `available-agent-runtimes-service.ts:288` already returns `not_reported` when the runtime uses an API key, so no billing read goes through the relay | Pass |
| `credential-proxy-local-server.ts` | 143 made the routes type file-local; this ticket's nullable `integrations` kept (relay-only hosts) | Pass |
| `build-studio-server.ts`, `integration-connection-service.ts`, `agent-run-input-contract.ts` | both sides' additions kept (vault sharing, HTTPS port, Key Vault page; "key vault" text; `keyProblem` on refusals) | Pass |
| `run-pass-registry.ts` (`58b7928b5c`) | `PassHolder` exported again: 143 narrowed it, this ticket's consumer needs it; build caught it | Pass |
| `TokenUsageAnalyticsView.vue` | 882's `NO_USAGE` condition with this ticket's border without shadow | Pass |
| `grok-build-mcp-readiness.ts` | removed by 882 (readiness by the agent-tool MCP endpoint's tool-list read), which resolves CR-006's cause | Pass |

### Checks Run (round 6)

macOS, Node 22, isolated `HOME`, one worker, load 10.5.

| Check | Command | Result |
| --- | --- | --- |
| Conflict markers | `git grep -E '^(<<<<<<<|>>>>>>>) '` outside tickets | none |
| Intersection unit tests | the changed unit tests of both sides and `58b7928b5c`, plus `tests/unit/agent-execution/backends/{grok,acp}`, `tests/unit/runtime-management/grok`, `tests/unit/credential-proxy` | 28 files, 286 passed |
| Build, gates, integration | reused IMP-29 to IMP-33 (518 unit, 69 integration, 11 Nuxt; web gate, codegen, contract dist, catalog, guards, cycles) | accepted |

### Findings

- None. CR-006 (prerequisite) is satisfied in source by autobyteus-882 through this merge; it stays open for evidence until API/E2E reruns the live Grok case (API-08h first).

### For API/E2E (not source findings)

- Server type gate +1 (846/275 vs 845/274): `tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts`, incoming from 882 unchanged. `:245` compares the vault source `kind` with `"test"`, which no longer exists (`secret-vault-source.ts:49`: `"application"` with optional `testTarget`), so its "disposable vault only" guard never fires at run time. `:575` calls the removed `saveProviderApiKey`; `:576` mocks `isRelayed`, which no longer chooses the route (`provider-relay-access.ts` `routeFor` and the auth choice). Restore the guard through `testTarget` before running it, and select the Grok API-key choice and key instead.

### Latest Result (round 6)

- Review Decision: `Pass`; Score 10/10, every category 10; no open source findings
- Recommended Recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)

---


## Round 5: API/E2E Failure-Origin Review (CRR-005)

The round 4 implementation review (CRR-004, Pass) and earlier rounds follow below.

### Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`; Current Code Review Revision ID: `CRR-005`; Current Review Round: 5; Review Scope: `N/A`; Prior Round: 4 (CRR-004, Pass); Latest Authoritative Round: 5
- Trigger: API-REV-002 Fail (76%), API-F02 (UC-014, REQ-015, AC-015, Grok Build); E2E commits `4aed9e40e5`, `cf2bda28d2`, `08865b1917`; evidence `492b7a0797`
- Reviewed: `api-e2e-execution-coverage-report.md` (Cases, Acceptance-Criteria Proof, API-F02), `api-e2e-revision-record.md`; evidence `API-08h` to `API-08h4`
- Failing case: API-08h to API-08h4: `createAgentRun` fails before any prompt with `AgentCreationError` `ACP_MCP_SERVER_NOT_READY` on two offered models (including `grok-4.7`)
- Failing command (from the root, after the server build, fresh `ISO_HOME` with only the DEC-042 0600 file): `env -i HOME="$ISO_HOME" PATH="$PATH:/usr/sbin:/sbin" TMPDIR="$TMPDIR" AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780 RUN_VAULT_TOOL_E2E=grok_build pnpm -C autobyteus-server-ts exec vitest run --no-watch --maxWorkers=1 tests/e2e/runtime/runtime-management/key-vault-runtime-tool.e2e.test.ts -t 'AC-015: a live'`

### Scenario Basis

- Valid supported scenario: AC-015 asks for a real Grok Build tool turn with a Key Vault key through the relay. Starting a run hands Grok the run's agent-tool MCP server at `session/new`; the run waits for that server's readiness (`grok-build-session-profile.ts:52-55`, 15 s).

### Cause (Reproduced)

- The readiness rule accepts only Grok's per-server notification `_x.ai/mcp/server_status` (`grok-build-mcp-readiness.ts:3-23`, `grok-build-session-profile.ts:60-63`). Recorded Grok 1.0.41 traffic sends it after `_x.ai/mcp_initialized` (`tests/fixtures/grok-acp/mcp.jsonl`, `mcp2.jsonl`).
- Grok 2.0.25 (installed; `grok --version`: "2.0.25 (d45bc0d81417, public 1.0.116) [unified]") never sends it. A direct probe with no AutoByteus server involved (`evidence/code-review/CRR-005-grok-mcp-probe.mjs`, output in `.log` beside it): Grok completes `initialize`, `notifications/initialized` and `tools/list` against a working HTTP MCP server, then sends `_x.ai/mcp_initialized` with **empty** params and no `server_status`. For an unreachable server it sends exactly the same. So the aggregate notification cannot tell a usable server from a failed one, as API/E2E suspected, and the current readiness rule can never be met on this Grok version.
- Not caused by this ticket: the ticket changes only comments and the relay route in `runtime-management/grok/` (`grok-build-launch-profile.ts`, `grok-build-capability.ts`); the adapter files `grok-build-mcp-readiness.ts` and `grok-build-session-profile.ts` are unchanged since autobyteus-387. The probe uses no code of this branch, so every Grok run with an MCP server fails the same way on the base commit with Grok 2.0.25, whatever its sign-in.
- Not detectable in source review: it depends on the external CLI's newer protocol; the code matched the recorded 1.0.41 behavior.

### Classification

- CR-006. Ticket Scope: **prerequisite**. (1) The ticket cannot reach AC-015 for Grok while this stays: no Grok run starts. (2) The functionality is the Grok Build runtime's MCP readiness, not Key Vault. Routed as `Requirement Gap` naming a prerequisite, as `ticket-scope.md` requires; no Local Fix.
- Also urgent beyond this ticket: with Grok 2.0.x every Grok Build run with agent tools fails to start on any build that has this adapter, including released ones.
- Suggested prerequisite Task: "Grok Build MCP readiness on Grok 2.0.x: Grok 2.0.25 no longer sends `_x.ai/mcp/server_status`, and `_x.ai/mcp_initialized` has empty params for working and unreachable servers alike. Decide a readiness proof that holds on 1.0.41+ and 2.0.x (for example another per-server signal of 2.0, or AutoByteus's own MCP endpoint observing the session's `initialize`/`tools/list`), record new 2.0.25 fixtures, and keep the refusal for a server that is really not ready." Evidence: the probe and log above, API-08h4.
- Other API-REV-002 results are not reviewed here (API-F01 resolved by API/E2E; Claude DEC-043 and Antigravity DEC-044 are Solution Designer decisions).

### Latest Result (round 5)

- Decision: `Requirement Gap` (prerequisite), CR-006; recipient `/solution_designer`. No score change (failure-origin round).

---


## Round 4: Implementation Review (CRR-004)

Rounds 3 (failure origin) and 1–2 (implementation review) follow below; their findings are resolved here.

### Review Round Meta

- Review Entry Point: `Implementation Review`
- Current Code Review Revision ID: `CRR-004`; Current Review Round: 4; Prior Review Round Reviewed: 3 (CRR-003, Design Impact CR-005); Latest Authoritative Round: 4
- Review Scope: `Full Re-Audit` of the delta (the change spans many owners beyond the prior findings' files and adds a shared field to data shapes: `AgentOperationResult`, input dispositions, team and presentation `ERROR` details). Structural checks rerun for the delta; unchanged round 1–2 evidence carried forward for code outside it.
- Trigger: IR-003 and IR-004 together; source `a9d72ae6f6..c664113f97` (`cd0eeb16f5`, `398461e116`, `5427587427`, `c664113f97`), handoff and evidence `2c7eed4922` (IMP-24 to IMP-28)
- Design basis: SR-032 to SR-035 (`data-contract.md` C11; `design-spec.md` "Where `key_problem` Travels"), ARCH-REV-004 to ARCH-REV-007 (Pass; AR-014 Low: `mapInputDisposition`)
- Relevant Implementation Revision IDs: IR-003, IR-004. API/E2E: API-REV-001 (API-F01 open until rerun). Delivery: N/A.

### Scope

- Read the whole source delta (35 server source files, `key-problem.ts`, presentation and team-stream contracts, four web protocol files) and its tests.
- Exclusions: API/E2E test files (test-code review after API/E2E passes); `design-review-report.md` and `architecture-review-revision-record.md` show uncommitted reviewer edits in the worktree, not part of this review.

### Behavior Checked Against SR-032 to SR-035

| Rule | Code | Result |
| --- | --- | --- |
| Failed turn: `message` = `keyProblemText` with a key problem; provider text only to the node log | `agent-turn-failures.ts:106-111` (redacted `console.warn`, the folder's convention) | Pass |
| Every `ERROR` (diagnostic too) of a run with a key problem carries `key_problem` and the owner text; `details` dropped; the native error answer's content replaced | `lifecycle-status-event-transformer.ts:49-54,72-81`; problem read once per `ERROR`/error answer and passed to `AgentTurnFailures` (the only events that make a failure, `agent-turn-failures.ts:61-70`) | Pass |
| Team, Org and web carry the field | `collaboration-agent-presentation-adapter.ts`, `agent-presentation-message-projector.ts`, `team-agent-event.ts`, `agent-run-event-message-mapper.ts`, contracts `src` + tracked `dist`, web `messageParser`/`messageTypes`/`teamStreamDtoAdapters` | Pass |
| Application, live stream and read back | projector `TURN_FAILED` (agent and member), conversation mapper (`TURN_FAILURE` both forms) use `applicationErrorText`. Raw runtime `ERROR`, `ASSISTANT_COMPLETE` and segment-end metadata are not projected to applications; a native error answer is not stored as assistant memory (`llm-response-pipeline.ts:38`) | Pass |
| `RUN_FAILED`, `lastErrorMessage` | `agent-run-service.ts:296` (canonical failure observer now keeps the turn's key problem until its error status, `agent-run-canonical-failure-observer.ts:18-31`), `team-run-service.ts:376-380` | Pass |
| Refused start, input, Continue, switch, restore | `keyProblemOfError` (cause chain, `AggregateError`, cycle-safe) at activation (`describeActivationFailure`), relay start (`AgentCreationError.keyProblem`), team restore (`unrestorableRoot`, `cause: restored`), member switch; app boundary in one file `application-run-errors.ts` (`applicationFailureText`, `throwApplicationRunError`) used by host (`requireAcceptedInput`, all four input paths), launch, continuation (`RUN_NOT_RESTORED`, Continue, switch), control, recovery, reentry; `mapInputDisposition` passes `keyProblem` (AR-014) | Pass |
| No other application sink left | search of `application-*` sources for raw `error.message`: the rest are worker, package, readiness or dispatch errors, none carries a run's key problem (`getProviderCredentialSetting` lists status, does not throw one) | Pass |
| Owner keeps the full text | activation card, `AgentOperationResult.message`, restore refusal `message` = `keyProblemText` | Pass |

### Prior Findings

| ID | Status | Evidence |
| --- | --- | --- |
| CR-005 (Design Impact) | Resolved in source; API-04h rerun by API/E2E pending | SR-032–035 implemented as above; IMP-25 reproduced both bypasses red, then green |
| CR-004 (Low) | Resolved | `cd0eeb16f5`: "must be a full path like 'projects/…'" |

### Structure

- Dependencies: new edges point from features to `autobyteus-ts/secrets/key-problem.ts` (shared leaf) and within `application-orchestration/services`; the scope keeps input mapping at the host (`c664113f97`) to avoid a file cycle. IMP-28: 0 new reciprocal pairs, same group notes. Pass.
- Ownership: both texts and `keyProblemOfError` live only in `key-problem.ts`; the application boundary rule lives in one file. No duplicated text logic. Pass.
- Size: no changed source file crosses 500 lines (largest delta `application-orchestration-host-service.ts`, net smaller).

### Checks Run (round 4)

macOS, Node 22, isolated `HOME`, synthetic values; load 6.6.

| Check | Command | Result |
| --- | --- | --- |
| `autobyteus-ts` | `vitest run tests/unit/secrets/key-problem.test.ts tests/unit/tools/search/vertex-ai-search-strategy.test.ts --maxWorkers=1` | 22 passed |
| Server, changed tests plus `tests/unit/application-agent-streaming` and `tests/unit/agent-execution/events` | `vitest run <files> --maxWorkers=1` | 24 files, 302 passed |
| Gates | reused IMP-28 (build, both type gates at baseline, catalog, hygiene, licensing, contract dist, cycles) | accepted |

### Residual Risks (round 4)

- `RunKeys.problemOf` stays set from a failed lookup or refusal until the run's next good key request. An unrelated `ERROR` of that run in between (for example before the next turn's first model call) is shown as the key problem and loses its own text. This follows SR-034's "a run that has a key problem at that moment"; worth an API/E2E look, not a finding.
- If a native run's error status ever arrives after the microtask that follows `TURN_COMPLETED`, `RUN_FAILED` carries no text (null), not private text.
- API-04h must be rerun by API/E2E with the owner and application assertions (first and later inputs, Continue, reopen), as the handoff asks. Step 2 live checks stay open (DEC-042).

### Latest Result (round 4)

- Review Decision: `Pass`; Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10; no open findings
- Recommended Recipient: `/api_e2e_engineer`, then `/implementation_engineer` (informational)

---


## Round 3: API/E2E Failure-Origin Review (CRR-003) — CR-005 resolved in round 4

The implementation review result of round 2 (CRR-002, Pass) follows below this section, unchanged except where marked "Round 3".

### Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-003`; Current Review Round: 3; Review Scope: `N/A` (failure-origin round); Prior Review Round Reviewed: 2 (CRR-002, Pass); Latest Authoritative Round: 3
- Trigger: API/E2E API-REV-001 Fail (55%), API-F01; E2E changes `893692109b`, evidence and reports `34402f79a1`. Product source unchanged since `306d6d04e7`.
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`. Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (Cases, Acceptance-Criteria Proof, Preliminary Classification). API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`. Relevant API/E2E Revision IDs: API-REV-001.
- Context: `requirements-doc.md` REQ-017, DEC-040, AC-006; `data-contract.md` C11; `design-spec.md` DS-007 and the "Where `key_problem` Travels" table (`:399-420`).
- Failing Case IDs: API-04g, API-04h (AC-006, REQ-017, C11, DS-007; during AC-002 Use and DEC-040 Continue).
- Exact Failing Command: from the repository root, after the server build (IMP-16 setup), no live gate: `env -i PATH="$PATH:/usr/sbin:/sbin" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec vitest run --no-watch --maxWorkers=1 tests/e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-resume.e2e.test.ts -t 'AC-002: Use'`
- Failure Evidence Paths: `evidence/api-e2e/API-04h.log` (both pairs, own vault and connected node, assertion at test line 508), `evidence/api-e2e/API-04g.log`.

### Scope

- Reviewed: the failing assertion and its basis; `agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts` (`fail`, `:103-117`); `ts/secrets/key-problem.ts` (`keyProblemText`, `:80-84`); the missing-key path `secret-management/resolution/secret-management-provider-api-key-resolver.ts:45`; `application-agent-streaming/services/application-agent-stream-event-projector.ts:43-46,67`.
- Exclusions: the rest of the API/E2E suite and its changes (including the removed C8 folder-editing case in `test-vault-editing.e2e.test.ts`); they get test-code review after API/E2E passes.
- How established: `Read` (code paths above). The failure itself was `Reproduced` by API/E2E on both nodes (API-04h); not rerun here. The evidence and the code agree exactly.

### Scenario Basis

- Valid supported scenario: a running native (AutoByteus) run's provider answers 401 for the run's key; C11 names "status 401 from any provider" as `KEY_REJECTED_BY_PROVIDER`. The test replaces only the provider's HTTP answer at the real Anthropic SDK's `fetch`; key selection, `RunKeys`, `AgentTurnFailures`, the stream, history replay and Continue are production paths.
- Observed: `TURN_FAILED.key_problem` is correct (problem, keyring, label, vault) live and on replay, and Continue takes the key in use (DEC-040). The failure's `message` is the provider error ("Error in Anthropic streaming: Error: 401 …invalid x-api-key"), not the C11 English text.

### Cause

- `AgentTurnFailures.fail` (`agent-turn-failures.ts:106-114`) adds `key_problem` but always copies `error.message`. For a key that could not be read, that message already is `keyProblemText`, because the resolver throws `MissingApiKeyError` with it (`secret-management-provider-api-key-resolver.ts:45`). For a key the provider refused, the error comes from the SDK, so the message stays the provider's text. The two key problems reach readers without `key_problem` differently.
- The test's expectation follows C11 ("`message` stays a complete English text for readers without this field") read with REQ-017 ("names the provider, the label and the vault, and what to do"), and the missing-key path already behaves that way.

### Why this is not a Local Fix

- The direct fix (message = `keyProblemText(keyProblem)` whenever there is one) would send the key label and the sharing node's name and address to applications as well: the application stream projects only `message` for `TURN_FAILED` (`application-agent-stream-event-projector.ts:43-46`). The design's "Left as it is" row (`design-spec.md:418`) keeps `application-agent-streaming` unchanged *because* "an application must not learn another node's address or a label". The missing-key path already breaks that rule today (round 1 candidate C-07, kept as a residual note, not routed).
- So the design holds two rules that cannot both be kept: C11's complete English `message` for readers without the field, and no label or address for applications through the same `message`. Choosing between them, or splitting what an application receives, changes a design decision (a "Left as it is" owner would change). Implementation cannot settle this alone.

### Finding

#### CR-005 — Design Impact: what a failed turn's `message` carries for a key problem

- Failing cases: API-04g, API-04h (AC-006, REQ-017, C11, DS-007).
- Problem: for `KEY_REJECTED_BY_PROVIDER`, `message` is the provider's raw error; for the other key problems it is `keyProblemText`, which carries label and vault address to applications contrary to `design-spec.md:418`.
- Decision needed from the Solution Designer: (1) whether `message` of a failed turn with `key_problem` is always `keyProblemText` (C11, REQ-017); (2) what the application stream's `ERROR` text is for a key problem (for example the text without label and vault, or the code only), and therefore whether `application-agent-streaming` stays "Left as it is". Then the design names the owner of each text, and implementation changes `AgentTurnFailures` (and the projector if decided), with API-04h as the failing test to turn green.
- Classification: `Design Impact`. Recipient: Solution Designer.

### Earlier Review Gap

- A real gap in round 1. I read the missing-key path and wrote under C-07 that "for a key problem that message is the English text of `key-problem.ts`". I did not trace the refusal path's `message` against C11 "`message` stays a complete English text", which `agent-turn-failures.ts:110` shows directly. It was detectable in source review. Category 1 (Runtime Correctness) and the C-07 note should have raised it; the round 2 score stands as recorded, and the open question now sits in CR-005.

### Classification And Recipient

- `Design Impact` (CR-005) → Solution Designer, `/solution_designer`. CR-004 (Low, "like like") stays open with implementation.
- Not affected: the rest of API-REV-001. API/E2E reports the IMP-20 excess and stale imports resolved at an unchanged baseline (API-05a,b); remaining gates are planned for the next round.

---


## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (UC-001 to UC-020, REQ-001 to REQ-022, DEC-001 to DEC-042)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, through the design's citations (F-14, F-29, F-36, F-41, F-43)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-029, SR-030, SR-031)
- Design Spec Reviewed As Context: `design-spec.md` (SR-029)
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md` (C1 to C13); Product Design revision 20 `ui-ux-spec.md` (DC-01, links); `follow-ups.md`
- Relevant Solution Revision IDs: SR-029, SR-030, SR-031
- Design Review Report Reviewed As Context: `design-review-report.md`, round 3 (`ARCH-REV-003`, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-002) and evidence IMP-01 to IMP-20
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review` (round 1 was `Full Review`). Evidence: `f362e96c8e..306d6d04e7` changes production code only in the two files of CR-001 and CR-004 (`workspace-path-utils.ts`, `vertex-ai-search-strategy.ts`); the rest is the tests named by CR-002, `TEST-CATALOG.md` (CR-003) and one test title (baseline fix `306d6d04e7`). No spine, shared interface or data shape changed.
- Trigger: round 2, implementation handoff IR-002 (Local Fix for CRR-001), fixes `80655e0a32`, `5798316a1d`, baseline fix `306d6d04e7`, evidence `437ec70912`. Round 1: IR-001 (Large / High), source `b2d014b1be..3419d9633f`, handoff `7b0dd0a604`; both steps: Keys `deafd36340`; Sharing `da871dfc91`, cutover `942a2393e1`, `28a8486a23`, fixtures `4059af41a8`, `3419d9633f`
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; confirmed by the diff (about 280 non-test source files over server, `autobyteus-ts`, web, launcher; network admission, a new client kind, a migration, four runtime launches)

## Review Scope

- Changed implementation and behavior reviewed: the focus areas the handoff asked for (admission, pin-before-write, C2/C6 concurrency, C7 interruption, C8 protection, run and relay lifecycle, Settings) and every design spine with a code path.
- Round 2: the IR-002 diff in full (9 files) and evidence IMP-15 to IMP-20. Round 1 files below were read at `3419d9633f`; outside the two fixed files they are unchanged at `306d6d04e7`.
- Files / areas reviewed:
  - `autobyteus-ts/src/secrets/`: `shared-vault-https.ts`, `shared-vault-client.ts`, `shared-vault-messages.ts`, `vault-access-key.ts`, `test-shared-vault.ts`, `provider-api-key-resolver.ts`, `key-problem.ts`; `llm/api/provider-client.ts`, `llm/base.ts`, `llm/errors/refused-api-key.ts`, `openai-compatible-llm.ts`; `tools/file/workspace-path-utils.ts`
  - server: `api/security/node-access-gate.ts`, `node-route-permissions.ts`, `node-access/domain/*`, `compositions/node-access-composition.ts`, `private-network/private-network-listener.ts`, `node-https/*`, `api/rest/vault/*`, `key-vault/*`, `secret-management/{entries,keyrings,sharing}/*`, `run-keys.ts`, `vault-owners.ts`, `secret-vault-runtime.ts`, `secret-vault-source.ts`, `services/secret-management-service.ts`, `resolution/*`, `app-data-migrations/{migrations/label-saved-keys,domain}/*` and the registry, `credential-proxy/{credential-proxy-host,run-pass-revocation}.ts`, `credential-proxy/provider-relays/{provider-relay-access,provider-relay-proxy-routes,runtime-auth-setting,provider-relays}.ts`, `compositions/{build-studio-server,key-vault-composition,standalone-credential-proxy}.ts`, `server-runtime.ts`, `standalone-application-host/*`, Codex `thread/{codex-relay-provider,codex-unresumable-thread,codex-thread-manager,codex-thread-notification-handler}.ts`, `backend/codex-thread-bootstrapper.ts`, `agent-execution/domain/turn-failure-payload.ts`, `application-agent-streaming/services/application-agent-stream-event-projector.ts`, `key-vault/other-secrets.ts`
  - web: `stores/keyVaultStore.ts`, `pages/settings.vue` (section links), the `key_problem` hops by search
- Explicit exclusions: E2E test files and `test-support/live-e2e` (API/E2E owns them after this review; their stale state is recorded under API/E2E readiness); live providers and real keys (none used, DEC-042); packaged desktop build; web component templates were read only where the store or links depend on them (the rendered check is IMP-04/IMP-08).

## Use Cases And Behavior Basis

- Approved requirements basis understood: labelled keys per purpose with one in use; a node takes keys from its own vault or another node's; a run keeps the key it took; four runtimes can use a key through the proxy; one Settings page.
- Design spec's use cases and production paths verified against the implementation: yes, table below.
- Design review report and round confirmed: ARCH-REV-003 round 3, Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: one note for the Solution Designer under Residual Risks (application failure text); not blocking

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `key-vault-routes.ts:95` → `KeyVault.view` (serialized, `key-vault.ts:141`) → `NodeKeyrings.view`; health and `KEY_INDEX_MISSING` (`key-vault.ts:146-158`); list has no value or `entryId` (`node-keyrings.ts:24`) | – |
| UC-002, 004 | Confirmed | `KeyVault.add/edit` → `OwnKeyrings.add/update/remove`, one transaction (`own-keyrings.ts:200-220`, `vault-entries.ts:47`); Qwen tested before write (`key-vault.ts:176,192,242`); same label refused (`checkedLabel`); `addedAt` moves only with value or facts, strictly later (`own-keyrings.ts:52`) | – |
| UC-003 | Confirmed | own: `OwnKeyrings.use`; connected: `keyChoices`, removed when equal to the sharing node's in-use (`node-keyrings.ts:129-140`, C2 SR-020); run keeps key in `RunKeys` (`run-keys.ts:25-48`) | – |
| UC-005, 006, 010 | Confirmed | `setSharing` makes the certificate first (`key-vault.ts:91-99`, `node-certificate.ts:39`); access key `vak_<secret>.<fingerprint>` shown once, hash stored (`vault-sharing.ts:57-65`); revoke publishes to the gate (`:74-80`); `lastUse` at most hourly (`:101-108`) | – |
| UC-007 | Confirmed | connect = one list over the pinned socket, saved only after a good answer; choices kept whose key exists; address-only change keeps the access key and requires the fingerprint (`node-keyrings.ts:50-63`, `client.connect(!accessKey)`) | – |
| UC-008, 009 | Confirmed | `SecretManagementService.resolveKey` → `NodeKeyrings.resolve` → `SharedVaultClient.resolve`; 60 s list, 30 s back-off only with held keys, 24 h, 5 s deadline, refusal drops all, ask once more (`shared-vault-client.ts:54-178`) | – |
| UC-013 | Confirmed (CR-001 resolved in round 2) | address only, access key from a 0600 owner file, no symlink (`test-shared-vault.ts:14-39`); real app data folder ignores it (`secret-vault-source.ts:64`); 409 `VAULT_SET_BY_TEST_ADDRESS` (`key-vault.ts:69-73`); file-tool denial follows on-disk case on macOS/Windows (`workspace-path-utils.ts:27-30`) | – |
| UC-014, 015 | Confirmed | `routeFor` by C9 or C1 (`provider-relay-access.ts:161-174`); run pass, key taken at launch (`:214-251`); proxy swaps pass for the run's key, notes a refusal from 400/401 text (`provider-relay-proxy-routes.ts:164-203`); Codex provider name per key, unsubscribe before resume, answer checked (`codex-relay-provider.ts`, `codex-thread-manager.ts:259-291`) | – |
| UC-016 | Confirmed | `LabelSavedKeysMigration`: Claude setting, index, old settings; break on failure; index read back before removal (`label-saved-keys-migration.ts:33-91`, registry `liveKeyringIndexWriter`) | – |
| UC-017, 018 | Confirmed | single entries through `VaultEntries` (`secret-management-service.ts:58-72`); relayed calls per call through the peer forwarder (`provider-relay-proxy-routes.ts:119-136`) | – |
| UC-019 | Confirmed | `OtherSecrets.save` → each owner's service, refusals mapped (`other-secrets.ts:113-140`) | – |
| UC-020 | Confirmed | Product Design rev. 20 (IMP-04, IMP-08); old `section=api-keys` link opens Key Vault as DC-01 approves (`settings.vue:406`) | – |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | C8, AC-013 | Contract | an agent's file tool on any node | C8: "the file tools of every node refuse `~/.autobyteus-test/vault-access-key` and the node's own `node-certificate/`" | native `read_file` / `write_file` / `edit_file` with an absolute path | Explicit Edge | `resolveFileToolPath` → `resolvePhysicalCandidate` → `isWithin(denied)` | refused | data-contract C8; `workspace-path-utils.ts:8-60` | Supported Explicit Edge Scenario | Use |
| S-02 | TESTING.md "Choosing the path", catalog | Contract | implementation engineer | tests of the picked groups prove the changed owners at the handoff commit | `pnpm -C autobyteus-server-ts exec vitest run <file>` | Normal | unchanged tests that build the changed owners | pass, or are updated in the ticket | TESTING.md step 3-4; skill Ticket Scope "existing tests assert behavior this change removed" | Supported Normal Scenario | Use |
| S-03 | REQ-008, C6 transport | User | owner connects to another node | the access key reaches only the pinned node | Key Vault → Sharing → Connect | Normal | `requestSharedVault`: TLS handshake, fingerprint or public rules, then the request on the same socket | wrong certificate gets nothing | `shared-vault-https.ts:35-89`, H-1 | Supported Normal Scenario | Use |
| S-04 | NA-3 change, C6 node side | System | any network client | only the two registered reads over the node's own TLS skip admission | request to the node port | Normal | `NodeAccessGate.decide` | other routes and plain `http` keep admission | `node-access-gate.ts:61-73` | Supported Normal Scenario | Use |
| S-05 | C7 | Operational | node update | keys labelled once; a failure is retried, nothing lost | startup migration | Explicit Edge | `LabelSavedKeysMigration.execute` | as C7 | design Migration Plan | Supported Explicit Edge Scenario | Use |
| S-06 | REQ-003, DS-002, DS-007 | System | a run | keeps its key; a refused key is dropped; Continue takes the key in use | model call, proxy route | Normal | `RunKeys.keyFor/noteRefusedByProvider/release` | as the design | design DS-002, DS-007 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The file-tool denial compares paths case-sensitively; macOS and Windows file systems do not | S-01 | an agent asks `read_file` for `~/.autobyteus-test/VAULT-ACCESS-KEY` or `<data>/NODE-CERTIFICATE/node.pem` | `resolvePhysicalCandidate` keeps the caller's case (`fs.realpathSync` JS does not canonicalize case: checked, `/tmp/x/LOWER-FILE` → `/private/tmp/x/LOWER-FILE`); `isWithin` misses; the file is read | `workspace-path-utils.ts:17-29,58-60`; `fs.realpathSync.native` returns the on-disk case | Promote | This ticket | C8 names these paths and this ticket changed this normalization (IMP-10/11). CR-001, resolved round 2 |
| C-02 | Unchanged tests of picked groups fail against the reviewed commit | S-02 | run of the test file | `provider-relay.integration.test.ts`: 5 failed (host now takes `runKeys` from the vault runtime while the test passes only `management`; text "Settings → API Keys"); `server-runtime-app-data-migration-gate.test.ts`: 2 failed (denied path list now has the two C8 paths); `studio-preclose-order.test.ts`: 1 failed (HTTPS port hook last) | commands under Checks Run | Promote | This ticket | CR-002, resolved round 2 |
| C-03 | Tests changed in groups the Test Impact Plan did not pick | catalog rule (TESTING.md "Using the test catalog") | diff vs plan | `skills`, `extensions`, `app-pages`, `ts-agent` changed; `ts-tools` named only under Impact updates | Test Plan rows below | Promote | This ticket | CR-003, resolved round 2 |
| C-04 | `VertexAISearchStrategy` error text names `VERTEX_AI_SEARCH_SERVING_CONFIG`, a setting this ticket removed | C7 (setting removed), C1 `servingConfig` | owner saves a short serving config in Key Vault; a search runs | `search-provisioning-service.ts:25` → `vertex-ai-search-strategy.ts:18-21` tells the owner to fix a setting that no longer exists | code | Promote | This ticket | CR-004: setting name gone in round 2; the new text reads "like like" (still open, Low) |
| C-05 | `shared-vault-client.ts` and `test-shared-vault.ts` import `vault/secret-vault-types.js` and `vault/windows-exclusive-acl.js`; the Dependency Rules forbid `ts/secrets/vault/**` except ID types | design Dependency Rules | – | both are leaves (no `node:sqlite`, no store): `secret-vault-types` imports only `key-problem` types; the ACL helper only `node:os`/`child_process` | import read | Reject | – | the rule's reason ("a client needs no local vault") holds; the error type is the shared failure shape the server reads |
| C-06 | `secret-management/vault-owners.ts` imports `remote-access/services/computer-name.js` | design Dependency Rules | – | leaf service for the C4 caller name header; no reverse edge (checker: 0 new pairs) | checker output | Reject | – | needed by C4 `x-autobyteus-node-name`; not a back edge |
| C-07 | Application stream projects the turn failure `message`, which for a key problem now holds `keyProblemText` (node name, address, label) while the design's "Left as it is" row says "an application must not learn another node's address or a label" | design "Where `key_problem` Travels" | application run on a connected node; sharing node asleep | `application-agent-stream-event-projector.ts:43-46` | code; DS-007 also puts the English text of `key-problem.ts` in the message by design | Reject as a finding | – | the design itself sends this text as the message (DS-007); the row's reason reads as about the structured field. Noted for the Solution Designer under Residual Risks |
| C-08 | `relay-offer.ts` reads statuses one after another; on a connected node with nothing held during an outage each status waits up to 5 s | C6 | a connected node that is also a relay node, after a restart, while the sharing node sleeps | offer slow, not wrong | code | Reject | – | no supported requirement on offer latency; C6 asks again "at once" by contract; combination not in the use cases |
| C-09 | `NodeCertificate` and `VaultSharingFile` refuse to start the node on an unreadable or unsafe file | design ("never replace a damaged identity") | damaged file | start fails with a fixed message | code | Reject | – | deliberate per design; no requirement to start without them |
| C-10 | `ProviderClient.usedKey` is per client; concurrent calls could note the wrong key | DS-007 | – | `RunKeys.noteRefusedByProvider` drops only the exact key it handed out (`run-keys.ts:51-58`) | code | Reject | – | identity check makes it harmless |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Round 2: CR-001 resolved. `resolvePhysicalCandidate` now resolves the existing ancestor with `fs.realpathSync.native` and lower-cases the whole physical path on `darwin`/`win32`, for denied paths at configuration and for each request alike, so the not-yet-created suffix (`node-certificate/` before first sharing) is folded too; the returned path keeps the caller's form. Over-denial on a case-sensitive APFS volume is conservative and acceptable. Test covers both paths before and after creation plus an allowed sibling (`workspace-path-utils.test.ts:37-58`, red then green in IMP-15). Round 1 trace: pin before write (`shared-vault-https.ts:47-56`, request on the checked socket through `createConnection` with no `agent`, H-1 avoided; one 5 s deadline; 401/403/404 mapped; 4 MB cap); gate (`node-access-gate.ts:61-73`: skip only for the two registered reads on our own TLS socket, forwarded `https` keeps admission and needs `x-forwarded-proto: https`, permission `vault_client` only there, `node-route-permissions.ts:136`); BL-2 (`node-https-port.ts`: first byte, 5 s wait and handshake limit, waiting sockets closed at `preClose`, TLS socket mapped to its raw socket for the private-network caller); C6 (`shared-vault-client.ts`); C2 (`KeyVault` serializes page commands and `view`, so a rename write cannot undo a disconnect or a choice); C7 (`label-saved-keys-migration.ts`); RunKeys and relay lifecycle (release with the pass at both run managers, standalone too); Codex resume three steps | – |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | C1–C13 fields and refusals match (`key-vault-routes.ts:14-53`, `shared-vault-routes.ts:5`); Product Design DC-01 link kept; IMP-04/08 rendered | – |
| Data contract followed | 2 | Pass | C1 index (`keyring-index.ts`, `own-keyrings.ts`), C2 (`vault-connection-store.ts`), C3 hashes only, 0600 file (`vault-sharing-file.ts`), C4 messages parsed strictly (`shared-vault-messages.ts`), C6 memory only, C8, C9 settings (`runtime-auth-setting.ts`), C11 (`key-problem.ts`, `refused-api-key.ts`), C13 codes | – |
| Approved persisted-data transition decision followed | 2 | Pass | `Migration Required`: one migration last in the registry; Claude setting first; index written once (`labelSavedKeys` skips when present); old settings removed only after the index is read back (`liveKeyringIndexWriter.hasIndex` reads `list()`); failure → FAILED, retried; `KEY_INDEX_MISSING` without the index (`own-keyrings.ts:222-238`); no tolerant reader | – |
| Reusable owned structures check | 2 | Pass | `KeyringSummary`, `ResolvedKey`, `KeyProblem`, access key form each in one file of `ts/secrets` | – |
| Shared-structure tightness | 2 | Pass | `KeyFacts` carries `baseUrl`/`servingConfig` once; no parallel shapes | – |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-010 follow the design's owners; DS-007 attached at `RunKeys` and the proxy route | – |
| Off-spine concern clarity | 3 | Pass | transport, certificate, Qwen check, addresses, launch forms stay off the main line | – |
| Task design health assessment preserved | 4 | Pass | one writer (`OwnKeyrings`), facts in the key's record, proxy only, `routeFor` only (`RELAYED_RUNTIME_KINDS`, `whenRelayed` gone) | – |
| Ownership boundary preservation | 4 | Pass | `OwnKeyrings` the only index writer; `VaultEntries` the only encryption; `SharedVaultClient` the only reader of another vault; `VaultSharing` the only answerer; routes read no credential | – |
| Existing capability reuse | 4 | Pass | hashed credential (`generateCredential`, `hashSecret`), revocation source, session renewal, network facts reused | – |
| Repeated coordination ownership | 4 | Pass | DEC-013 decided only in `KeyVault`; route decision only in `routeFor` | – |
| No unjustified duplication | 4 | Pass | five `clientPromise` copies replaced by `provider-client.ts` | – |
| Empty indirection check | 4 | Pass | migration ports `KeyringIndexWriter`/`ServerSettingMover` are the guideline's ports with a reason (migration imports neither vault nor settings) | – |
| Authoritative Boundary Rule | 4 | Pass | consumers use `SecretManagementService`/`RunKeys`; the page uses `KeyVault`/`OtherSecrets` | – |
| Dependency graph check | 5 | Pass | `pnpm check:module-cycles --ticket` on `7b0dd0a604` (target `4452aedf72`, base `b2d014b1be`): exit 0, **0 new reciprocal folder pairs**; 7 review notes: new in-group edges from runtime launchers to `run-provider-relay.ts`/`provider-relay-access.ts` and `key-vault` → its owners, all allowed by the design's Dependency Rules; `secret-management` imports none of the forbidden folders (import read); C-05, C-06 rejected | – |
| Visible dependencies check | 5 | Pass | collaborators passed through `composeVaultSharing`/`composeKeyVaultPage`/constructors; `getSecretVaultRuntime()` lookups per command where the vault opens later (named in the design) | – |
| Interface boundary clarity | 6 | Pass | `resolveForUse` vs `resolveKey`; `RunKeys.keyFor(runId, consumer)`; `PUT …/in-use` documented two meanings (C13) | – |
| Separation of concerns and file responsibility | 7 | Pass | one owner per file as mapped | – |
| File placement | 7 | Pass | `key-vault/`, `node-https/`, `secret-management/{entries,keyrings,sharing}`, five files directly in `ts/secrets` (design's reason) | – |
| Flat-vs-over-split layout | 7 | Pass | – | – |
| Naming quality | 8 | Pass | keyring, key vault, vault access key used consistently | – |
| Patch-on-patch complexity control | 9 | Pass | `28a8486a23` reshapes (serialized `view`, strictly later `addedAt`) rather than wrapping | – |
| Relevant test scenarios and assertions | 11 | Pass | added unit/integration tests target the AC rows of the plan (wire bytes, wrong certificate, gate, 5 s, migration cases, RunKeys) per IMP-06/10/11 | – |
| Test fixtures/helpers reusable and coherent | 11 | Pass | `stub-provider-client.ts`, `provider-relay-access-double.ts` | – |
| No stale tests retained in changed scope | 11 | Pass | Round 2: CR-002 resolved. `provider-relay.integration` now builds a real `RunKeys` over the service double and asserts both a held key surviving removal and the node pass refusing with the Key Vault text (`provider-relay.integration.test.ts:46-60,132,190-196`); migration gate lists both C8 paths; pre-close order ends with `node-https-port`. IMP-16: the 8 cases pass; IMP-17/18: picked groups' integration layer run after `test:integration:prepare` (22 files, 91 passed, 39 gated skips) plus further owners; 118 unaffected results of my 121-file unit run reused. E2E stale state is API/E2E's (below) | – |
| Test Plan And Placement: tests changed outside the picked groups | 11 | Pass | Round 2: CR-003 resolved; the handoff picks `skills`, `extensions`, `app-pages`, `ts-agent`, `ts-tools` (and `context-files`, `user-files`, `agent-definitions`, `app-catalog`, `updates`) with decisions; IMP-19 maps all 126 present changed test paths to a picked group. Round 1 observation: `skills`: `tests/unit/agent-execution/backends/skills/mid-run-workspace-skills.test.ts`; `extensions`: `tests/unit/integrations/github/github-access-rule.test.ts` (plan names `extensions` as unaffected); `app-pages`: `components/applications/setup/__tests__/ApplicationLaunchReadinessNotice.spec.ts`, `utils/application/__tests__/applicationLaunchReadinessNotice.spec.ts`; `ts-agent`: `tests/integration/agent/output-limit-recovery-flow.test.ts`, `tests/unit/agent/loop/llm-phase-summary-output-limit.test.ts` (the `clientPromise` search hit, labelled `ts-llm` in the plan); `ts-tools`: `tests/unit/tools/file/workspace-path-utils.test.ts` (named in Impact updates only) | – |
| Test Plan And Placement: added/moved/renamed tests in their group's folder | 11 | Pass | added tests sit in `node-access`, `migrations`, `ts-other`, `ts-llm`, `codex-runtime` and web `settings` folders; `pnpm check:test-catalog` OK (IMP-12: 3658 files, 65 groups) | – |
| Test Plan And Placement: catalog entries and check | 11 | Pass | no new group needed; check OK (IMP-20: 3658). Round 2 added to "Changes that reach other features": `skills` for Codex thread configuration (item 1) and `app-pages` for a Settings section rename (item 3) | – |
| API/E2E readiness | 11 | Pass with recorded blockers for API/E2E | the server type gate (+20, all E2E/harness, IMP-13) and hygiene (6 stale E2E imports, IMP-12) are E2E files API/E2E agreed to own after review; their exact list is in IMP-13; the packaged marker needs a fresh build (IMP-14). These do not need implementation changes | – |

## Source File Size And Structure Audit (If Applicable)

Nonempty lines, changed implementation source only (tests, fixtures, generated excluded). No file over 500; the largest changed files grew only slightly.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/services/server-settings-service.ts` | 490 | 498 | Pass | No | Pass | Pass | – | – |
| `autobyteus-server-ts/src/config/app-config.ts` | 475 | 487 | Pass | No | Pass | Pass | – | – |
| `autobyteus-server-ts/src/runtime-management/agent-runtimes/agent-runtime-status-service.ts` | 477 | 482 | Pass | No | Pass | Pass | – | – |
| `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-thread.ts` | 475 | 480 | Pass | No | Pass | Pass | – | – |
| `autobyteus-web/pages/settings.vue` | 413 | 459 | Pass | No | Pass | Pass | – | – |
| `autobyteus-server-ts/src/key-vault/key-vault.ts` | new | 259 lines churn | Pass | Yes (new) | one owner (page commands); validation, Qwen check, Others, TLS and storage elsewhere | Pass | – | – |
| `autobyteus-server-ts/src/secret-management/keyrings/own-keyrings.ts` | new | 240 lines churn | Pass | Yes (new) | one owner (index changes); format in `keyring-index.ts` | Pass | – | – |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | old GraphQL key mutations, folder test vault, `pnpm test-vault`, `--edit-test-vault`, `CLAUDE_AGENT_SDK_AUTH_MODE`, `QWEN_BASE_URL`, `VERTEX_AI_SEARCH_SERVING_CONFIG` readers removed. `section=api-keys` → Key Vault is approved by Product Design DC-01 |
| No legacy old-behavior retention | Pass | no tolerant reader of the old key form (C7) |
| Dead code removed in touched files | Pass | old test vault modules and forms removed; the removed setting's name is gone from the Vertex text (CR-004) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| none open | – | round 1 item (`VERTEX_AI_SEARCH_SERVING_CONFIG` text) removed in `80655e0a32` | – | – |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the test vault folder, `pnpm test-vault`, `--edit-test-vault`, the removed settings and NA-3 change.
- Files or areas likely affected: root `AGENTS.md` (still says `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` and `pnpm test-vault status`; on this branch a folder value stops a test start with `TEST_VAULT_ADDRESS_INVALID`), `TESTING.md` "Test vault", `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3, NA-5, NA-7, NA-10, NA-11), `docs/modules/{secret_management,credential_proxy,agent_runtimes,codex_integration,antigravity_cli_runtime,llm_management}.md`, `docs/{settings,applications}.md`, `GLOSSARY.md`. Owners per the handoff: API/E2E (testing instructions) and Delivery (project docs).

## Additional Material Premise Validation (When Required)

None new or reclassified. The design review's premises (X-5 to X-7 Codex resume, H-1 socket trap, X-8 cycles) are confirmed in the code.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | – |
| 2 | Data Contract And Data-Model Tightness | 10 | – |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | – |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | – |
| 5 | Dependency Graph And Direction | 10 | – |
| 6 | API / Interface / Query / Command Clarity | 10 | – |
| 7 | Separation Of Concerns And File Placement | 10 | – |
| 8 | Naming Quality And Local Readability | 10 | – |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | – |
| 10 | Cleanup Completeness | 9.5 | CR-004 (Low) |
| 11 | Tests And API/E2E Readiness | 10 | – |

- Overall: 9.95 / 10 (average). Every category at or above 9.2; one open Low (CR-004, category 10).
- Round 1: overall 9.5; category 1 = 7 (CR-001), 10 = 9.5 (CR-004), 11 = 8 (CR-002, CR-003).

## Findings

### CR-001 — High, category 1: the C8 file-tool denial is bypassed by letter case on macOS and Windows — Resolved (round 2)

- Round 1 problem: `resolvePhysicalCandidate` used `fs.realpathSync` (keeps the caller's case) and `isWithin` compared exactly, so `~/.autobyteus-test/VAULT-ACCESS-KEY` or `<app-data>/NODE-CERTIFICATE/node.pem` passed the C8 denial on macOS and Windows.
- Round 2 verification (`80655e0a32`): `workspace-path-utils.ts:27` resolves the existing ancestor with `fs.realpathSync.native`; `:30` lower-cases the physical path on `darwin`/`win32`. Both sides of the comparison go through the same function (`configureFileToolDeniedPaths` and each request), so a missing suffix compares folded on both sides. The tool still receives the caller's normalized path. The added case-variant test covers both C8 paths before and after creation and an allowed sibling; it was red before the fix (IMP-15) and passes in my run.

### CR-002 — Medium, category 11: unchanged tests of picked groups fail on the reviewed commit — Resolved (round 2)

- Round 1 problem: `provider-relay.integration` (5 cases), `server-runtime-app-data-migration-gate` (2), `studio-preclose-order` (1) asserted replaced behavior; the picked groups' integration layer had not been run.
- Round 2 verification (`5798316a1d`): each test now asserts the approved behavior (real `RunKeys` over the service double, held key survives removal, node pass and a fresh run refuse with the Key Vault text; both C8 paths; HTTPS port hook last). IMP-16: the 8 cases pass. IMP-17/18: integration prerequisites built, 22 integration files of the selection run (91 passed, 39 gated skips) plus further owner files; my 118 unaffected unit results reused; the GitHub unit file misplaced in my integration list and the two live probes reclassified. IMP-17 also exposed a base-branch guard miss (`NAS-79/80` shorthand), fixed as a separate TESTING rule 9 baseline title fix `306d6d04e7`; guard passes.

### CR-003 — Low, category 11: Test Impact Plan misses five groups the diff changed — Resolved (round 2)

- Round 2 verification: the handoff's plan now picks `skills`, `extensions`, `app-pages`, `ts-agent`, `ts-tools` with per-test decisions, and lists the groups it leaves out with reasons; IMP-19 maps all 126 present changed test paths to a picked group. `TEST-CATALOG.md` "Changes that reach other features" now names `skills` (Codex thread configuration) and `app-pages` (Settings section rename); catalog check passes (IMP-20).

### CR-004 — Low, category 10: an error text names the removed setting — Open (Low), passed with

- Round 1 problem: `vertex-ai-search-strategy.ts` told the owner to fix `VERTEX_AI_SEARCH_SERVING_CONFIG`, a setting C7 removed.
- Round 2: the setting name is gone; the text now points to Key Vault. It reads "…must be a full path like like 'projects/…'" (`autobyteus-ts/src/tools/search/vertex-ai-search-strategy.ts:20`, doubled "like"); the test asserts only the prefix, so it does not catch it.
- Required action: drop the second "like". One word; fold it into the next implementation change of this ticket (any API/E2E-driven source fix, or before delivery). Does not block executable coverage.
- Classification: `Local Fix`, implementation.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- Round 2: no open `High` or `Medium`. One open `Low`: CR-004 (`Local Fix`, implementation), passed with. No Design Impact or Requirement Gap.

## Recommended Recipient

- API/E2E Engineer, `/api_e2e_engineer` (pass), then `/implementation_engineer` (informational).

## Residual Risks

- Round 3: C-07 is now part of CR-005 (Design Impact). Round 2 text: for the Solution Designer, not a finding (C-07): an application's agent stream gets the failed turn's `message`. For a key problem that message is the English text of `key-problem.ts`, with the sharing node's name and address and the key's label (`application-agent-stream-event-projector.ts:43-46`, `secret-management-provider-api-key-resolver.ts:45`). The design's row "Left as it is" gives as its reason that an application must not learn another node's address or a label; DS-007 puts this text in the message by design. Worth one sentence in the design on which one holds.
- E2E and harness: +20 server type diagnostics and 6 stale imports (IMP-12, IMP-13, unchanged in IMP-20) must be migrated by API/E2E before any gate is green; the packaged isolated-launch marker needs a fresh desktop build (IMP-14).
- C8 on macOS/Windows now also refuses case variants on a case-sensitive volume (over-denial, conservative). The native comparison was exercised on macOS only, not on Windows.
- Root `AGENTS.md` and `TESTING.md` still instruct the folder test vault; on this branch that value stops a test start (`TEST_VAULT_ADDRESS_INVALID`). Live checks with real keys on step 2 stay open until the Solution Designer provisions from `deafd36340` (DEC-042).
- Not exercised here: two machines over a LAN, Docker published port, Windows certificate ACLs, real Codex/Claude/Grok/Antigravity runs, release upgrade of a real vault.

## Checks Run

macOS, Node 22.23.1, 2026-12-20, isolated `HOME` under `/tmp`, synthetic values only, no real vault read.

Round 2 (`306d6d04e7`; machine load 38 on 10 cores, so only the narrowest run):

| Check | Command / Method | Result |
| --- | --- | --- |
| Changed `autobyteus-ts` tests | `pnpm -C autobyteus-ts exec vitest run tests/unit/tools/file/workspace-path-utils.test.ts tests/unit/tools/search/vertex-ai-search-strategy.test.ts --maxWorkers=1` | 2 files, 17 passed |
| Diff read | `git diff f362e96c8e 306d6d04e7` (9 files) | CR-001 to CR-003 resolved; CR-004 text typo |
| Server tests | reused IMP-16 (8 formerly failing cases pass), IMP-17/18 (selected unit and integration layers), IMP-20 (cycles 0 new pairs, catalog check, gates unchanged at +20 E2E/harness) | accepted: commands, commits and counts recorded |

Round 1 (`3419d9633f`):

| Check | Command / Method | Result |
| --- | --- | --- |
| Module graph | `pnpm check:module-cycles --ticket` on `7b0dd0a604` | exit 0; 0 new reciprocal pairs; 7 in-group notes dispositioned above |
| Build | `pnpm -C autobyteus-ts build` | OK |
| Focused server tests (search hits) | `pnpm exec vitest run tests/integration/credential-proxy/provider-relay.integration.test.ts tests/integration/runtime-management/claude/client/claude-sdk-client.integration.test.ts tests/unit/config/app-config.test.ts tests/unit/integrations/github/github-access-rule.test.ts` | 1 file failed (5 cases, CR-002), 2 passed, 1 skipped (gated) |
| Server unit, whole suite | `pnpm test:unit` | stopped after 154 files: machine load 37 on 10 cores (TESTING.md "Machine load"); one failure seen (CR-002) |
| Narrow server unit set | 121 files: the ticket's changed unit tests plus unchanged unit tests that name a changed owner, one worker | 2 files failed, 119 passed; 3 of 1496 cases failed (CR-002) |
| Server integration, picked groups | 24 candidate files | not run (load 27, prerequisites missing); run by implementation in IMP-17 |
| Case handling | `node -e` with `fs.realpathSync` and `fs.realpathSync.native` on a temp file | CR-001 evidence |
| Test catalog vs plan | `pnpm test-catalog:files <picked groups>` vs `git diff --name-status` | CR-003 |

## Latest Authoritative Result

Round 8 (CRR-008): `Pass`, 10/10; CR-007 resolved in source, API-03f rerun pending; recipient `/api_e2e_engineer` (section at the top). Round 7 (CRR-007, failure-origin): `Design Impact`, CR-007 (when a saved MCP or application secret reaches a running owner), recipient `/solution_designer` (section at the top). Round 6 (CRR-006): `Pass`, 10/10, merge intersection; CR-006 satisfied in source by autobyteus-882, live rerun pending; recipient `/api_e2e_engineer` (section at the top). Round 5 (CRR-005, failure-origin): `Requirement Gap` (prerequisite, Grok 2.0 MCP readiness), CR-006, recipient `/solution_designer` (section at the top). Round 4 (CRR-004): `Pass`, 10/10, no open findings, recipient `/api_e2e_engineer` (section at the top). Round 3 (CRR-003, failure-origin): `Design Impact`, CR-005, recipient `/solution_designer` (section at the top). Round 2 result, kept for reference:

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 10 = 9.5 (CR-004, Low); all others 10
- Passed with: CR-004 (Low, doubled "like" in the Vertex AI Search error text)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: round 2 resolves CR-001 to CR-003; the architecture verdict of round 1 stands. API/E2E owns the E2E/harness migration (IMP-12/13), the packaged marker (IMP-14) and step 2 live checks after provisioning (DEC-042).
