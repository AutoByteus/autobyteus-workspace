# Code Review Report — autobyteus-22 (small follow-ups batch: A, B, C, D.1, D.2, E)

## Latest Round: Implementation Review, round 2 (CRR-003): Pass

- Review Entry Point: `Implementation Review`, round 2. Prior rounds: CRR-001 (Pass) and CRR-002 (failure origin: Design Impact, CR-001).
- Trigger: `/implementation_engineer`, IR-002 (SR-004, ARCH-REV-004 Pass). Resolves CR-001 and applies DEC-011.
- Diff reviewed: code commit `e59cd3e6b5` (parent `5e6e3f2497`); docs and evidence in `69dd211d42`. No base merge this round: `5e6e3f2497` only edits ticket docs (CON-006 plan text).
- Review Scope: `Full Re-Audit`, limited to what changed. The delta changes a shared data shape (`RuntimeAvailability.signedOut?`) and the shared text owner's signature (now `RuntimeKind`), and it reaches files beyond CR-001's (the availability service and the four backends). So every structural check was rerun over the delta. Files the delta does not touch keep their CRR-001 evidence.
- Classification: Medium / High, unchanged and confirmed.
- Inputs read: `handoff-SR-004.md`; the SR-004 sections of `design-spec.md` (Data Contract §3, S-B5, Ownership Map, file mapping); `design-review-report.md` (ARCH-REV-004); `implementation-handoff.md` and `implementation-revision-record.md` (IR-002).

### Prior finding recheck

- **CR-001: Resolved.**
  - The fix: `LaunchUsabilityCheck.runtimeVerdict` now gives `signed_out` with `runtimeSignedOutDetail(kind)` when the availability carries `signedOut` (the Antigravity CLI provider sets it for `AGY_SIGN_IN_REQUIRED`, `runtime-availability-service.ts` L112–118) or when `facts.signedOutRuntimes` lists the runtime. It checks this before the plain-unavailable case.
  - Every admission frame embeds the detail correctly:
    - peer refusal: `remote-refusals.ts` L51;
    - same-node delegation: `delegator-catalog.ts` L45 and `catalog-delegation.ts` L120. Both strip the final period, and the detail is one sentence ending in a period, so no doubled period;
    - fallback notes and the router request.
  - The peer text was checked in full, with and without routing state (`remote-delegation-receiver.test.ts`).
  - Live proof is API/E2E's rerun of API-07b (peer and same node).

### Delta checks

| Check | Result | Evidence |
| --- | --- | --- |
| Behavior basis (AC-B5/AC-B6 delegated form; REQ-B1 with glossary names, DEC-010/011) | Confirmed | S-B5 traced in code: `unavailableRuntimes` keeps `{reason, signedOut}` → `runtimeVerdict` → `LaunchVerdict` → caller frames |
| Ownership | Pass | The text owner keeps both shared texts and has no name list: names come from `agentRuntimeName`. The provider owns the "signed out" fact; `LaunchUsabilityCheck` owns the verdict. Settings and the application launch validator still read `reason`, which is unchanged |
| Data contract / persisted data | Pass | `signedOut?: true` is in-process only; the GraphQL type maps fields explicitly (`toGraphqlRuntimeAvailability`). The `signed_out` fallback reason already belongs to the current `LAUNCH_CONFIGURATION_FALLBACK_REASONS`, so a stored fallback record with it needs no migration. `detail` is free text |
| Interface clarity | Pass | `runtimeNotSignedInText(kind)` and `runtimeSignedOutDetail(kind)` take `RuntimeKind`. `runtimeVerdict` keeps its `string` parameter and casts once; an unknown kind would show as given (the existing `agentRuntimeName` rule) |
| Vocabulary (Principle 15, GLOSSARY) | Pass | The short names are gone everywhere they were composed. Tests and the API/E2E e2e files were updated to the glossary names |
| Dead code / cleanup | Pass | `NotSignedInRuntime` and `RUNTIME_DISPLAY_NAMES` removed; the unread `runtime` field removed (the CRR-001 CAND-02 nit) |
| Preserved behavior | Pass | An unavailable runtime that is not signed out keeps `runtime_unavailable` with its own reason (tested). Model-Routing-on signed-out runtimes keep `signed_out`, now with the shared detail (tested for Codex App Server) |
| Tests | Pass | Launch check: both signed-out sources, a runtime-only default, the unchanged unavailable case. Provider: signed out vs other failures vs signed in. Receiver: refusal plus the full peer text |
| File size | Pass | `launch-usability-check.ts` 231, `runtime-availability-service.ts` 166, `runtime-not-signed-in-error.ts` 40 effective lines; deltas are small |
| Docs | Pass | `agent_execution.md` describes the admission refusal and the glossary names accurately |

### Candidates (CRR-003)

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| CAND-07 | `model-router.ts` L57 still says "`<Runtime>` is signed out" | Reject | That text is why the *Model Router agent itself* is inactive (`ROUTER_NOT_SET`/`SIGNED_OUT` router state, shown in Model Routing). It is not a refusal of a delegated agent's run, so AC-B5's delegated form does not cover it. SR-004 limits the Model Routing form to `runtimeVerdict` |
| CAND-08 | Signed out is now checked before unavailable, so a runtime both unavailable for another reason and listed in `signedOutRuntimes` would read as signed out | Reject (Not Reachable) | The Available Agent Runtimes reading records sign-in only after the install step succeeds (`available-agent-runtimes-service.ts` "install → sign-in → models"), so an uninstalled runtime is never in `signedOutRuntimes` |
| CAND-09 | The visible texts change to glossary names ("Codex App Server isn't signed in…") | Reject (not a defect) | Approved by DEC-011. It is a release-note item for delivery's merge plan (CON-004) |

### Checks reused / run

- Not rerun; the implementation recorded these on the code commit: IMP-12 (affected unit batch), IMP-13 (server typecheck), IMP-14 (unit suite: 1 pre-existing failure, as IMP-05), IMP-15 (integration: the FU-004 file only).
- Web, watcher and item C results stand: SR-004 changes no web or watcher file.

### Scorecard (CRR-003)

Categories 1–6 and 9–10 hold at their CRR-001 values or better: category 6 rises to 9.5 (glossary names), category 10 to 9.5 (CAND-02 removed). CR-001 is resolved, so category 8 (Runtime Correctness) returns to 9.4, pending live API-07b, and category 7 (API/E2E Readiness) returns to 9.5. Overall 9.5/10; every category ≥ 9.3.

### Result

- Review Decision: `Pass`
- Findings: none open (CR-001 resolved)
- Follow-ups added: none
- Next: API/E2E reruns API-07b on a peer and on the same node, then API-11 and API-12; all other round-1 results are reused.

---

## Earlier Round: API/E2E Failure-Origin Review (CRR-002)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-002`. Prior: `CRR-001` (Implementation Review, Pass). The rest of this report is the CRR-001 implementation review, kept because it is still valid; CR-001 below changes its scores for categories 7 and 8.
- Trigger: `/api_e2e_engineer`, API/E2E round 1 is a Fail (API-07b). Validated commit `4caada6c88` (product code = `ce22b7819e`); results at `ce94ecd3c6`.
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (API-07 row; AC-B5 and AC-B6 rows)
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Failing Scenario IDs: API-07b, for AC-B5 (delegated form) and AC-B6 (an Antigravity agent on another node)
- Exact Failing Commands / Execution Mode: `evidence/API-05-07-container-probe.mjs`. Two disposable container nodes (alpha and beta), paired; real agy 1.5.21, signed out on beta. Alpha's delegator calls `delegate_task` with `node: "beta"`, targeting beta's Antigravity agent.
- Failure Evidence Paths: `evidence/API-05-07-container-probe.json` (case `API-07b…`)
- Expected (AC-B5, DEC-009): "Antigravity isn't signed in on the node this agent runs on. Sign in to Antigravity in Settings → Agent Runtimes for that node."
- Observed: "The Agent Agy Agent on node \"beta\" cannot run there: Not signed in on this node. Run `agy` to sign in, and Model Routing is off on node \"beta\"."

### Failure-origin analysis

1. **The failing scenario is still approved behaviour.** AC-B5 says: "Antigravity's availability-check failure shows the shared text only (DEC-009), as a standalone run, a team member and a delegated agent show it". AC-B6 asks for the same on another node. Delegating to an agent on a paired peer whose runtime is signed out is a Supported Normal Scenario (SCN-B1; actor: the delegating agent's user; trigger: `delegate_task`). The test enters through the real trigger with a real signed-out agy, so the test is valid and not stale.
2. **The production path, confirmed in code at `ce22b7819e`.** The run is refused at delegation admission, before any run or activation exists:
   - `RemoteDelegationReceiver.start` → `CollaboratorAdmission.catalogTaskSourceOf` (`collaborator-admission.ts` L149) → `CollaboratorLaunchResolver.checkConfigured` (L125, L303).
   - Then `LaunchUsabilityCheck.runtimeVerdict` (`launch-usability-check.ts` L218–224) reads `unavailableRuntimes` → `getRuntimeAvailability("antigravity_cli")`. In `runtime-availability-service.ts` L107–109, that calls `listAntigravityModels()` and, on failure, returns `toAgyDiscoveryDiagnostic(error).message`, which is the capability's fixed `AGY_SIGN_IN_REQUIRED` text.
   - Then `CollaboratorAddError` → `REMOTE_REFUSAL.AGENT_CANNOT_RUN` (`remote-delegation-receiver.ts` L72–73), worded by the delegating node.
   - The observed text matches this exactly.
   - A same-node delegation uses the same admission check, so by code reading it shows the same fixed diagnostic (API/E2E did not run it live).
   - Grok passes this check because its availability does not depend on sign-in. It reaches activation, and API-07a shows the shared text.
   - The team-member and standalone forms do not go through this check, and they passed live (API-06).
3. **Origin.** The implementation does what the design spec says:
   - S-B4 step 0 maps `AGY_SIGN_IN_REQUIRED` only in the factory's `assertAvailable`. It says: "The capability and its discovery error stay as they are (Settings and model listing still use their fixed diagnostic)".
   - ARCH-REV-003 listed "runtime availability" among the callers left unchanged by DEC-009.
   - Data Contract §2 walks the delegated form only through activation: `ConfiguredAgentExecutionHandle` L358 → `CollaborationAgentActivationError`.

   Nobody traced that, for Antigravity, `getRuntimeAvailability` is also the delegation-admission gate, and that it refuses before activation. This is a missing entry form in the design (Principle 1, "Several kinds or forms"). It is not an implementation defect: no local change inside the reviewed design can fix it, because the design deliberately keeps the availability text. The fix needs a design decision:
   - which owner turns a signed-out runtime into the shared text at admission: `LaunchUsabilityCheck`/`runtimeVerdict`, the availability service, or the capability;
   - how the result combines with the admission refusal's own frame ("The Agent … on node … cannot run there: …, and Model Routing is off …");
   - whether Settings → Agent Runtimes keeps the fixed diagnostic.
4. **A related form to decide in the same revision.** With Model Routing on, a signed-out runtime is refused at admission with "`<Runtime>` is signed out." (`launch-usability-check.ts` L221–222; `model-router.ts` L57). That refusal is driven by `signedOutRuntimes` from the Available Agent Runtimes reading, which is not specific to Antigravity. The designer should decide whether AC-B5's "delegated agent" covers this form for all four runtimes. I have not checked this live, and I am not asserting it as a defect.
5. **Review gap (honest).** CRR-001 confirmed the AC-B5 carriers from the design's walk and from unit tests, without tracing `delegate_task` → admission. AC-B5 names the delegated form, so following that entry form (Principle 1) would have found this check in source review. The architecture reviews (ARCH-REV-002/003) had the same gap. Affected CRR-001 scores: category 8 (Runtime Correctness) 9.5 → 8.5 and category 7 (API/E2E Readiness) 9.5 → 9.0, both for CR-001.
6. **Not the cause:**
   - environment: real agy and real pairing, and Grok passes on the same setup;
   - test code: the probe asserts the AC text at the boundary the user reads;
   - a pre-existing problem unrelated to this change: the AC was written for this ticket and names this form.

### CR-001 — The delegated form of Antigravity's not-signed-in refusal shows the fixed diagnostic, not the shared text

- Protects: AC-B5 (delegated form) and AC-B6 (another node); REQ-B1, which asks for one error that names the runtime, the node and Settings → Agent Runtimes. Observed instead: "Run `agy` to sign in", with the runtime unnamed.
- Evidence: API-07b live (across nodes); the same-node form by code reading; the chain in analysis step 2.
- Classification: `Design Impact` (earlier design artifact incomplete: the delegation-admission entry form was not traced). Owner: Solution Designer.
- Scope: this ticket. It is an approved acceptance criterion of this ticket.
- Proportionate response: a design revision that names the admission owner and the text it shows, and decides the Model-Routing-on form (analysis step 4). Then implementation, source review, and API/E2E rerunning API-07b (across nodes and, if possible, on the same node).

### Failure-origin result

- Classification: `Design Impact`
- Recommended recipient: Solution Designer
- Reuse for the rerun: API-01..06, API-07a, API-08..10 and API-13..16 passed and are not affected by the admission path, so only checks that touch the revised code need rerunning (`reusing-test-results.md`). API-11 and API-12 are still owed on the fixed commit.

---

# CRR-001 Implementation Review (kept for reference)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/autobyteus-22-small-follow-ups/requirements-doc.md` (SR-002 + SR-003)
- Investigation Notes Reviewed As Context: `…/investigation-notes.md` (through the design spec's citations)
- Solution Revision Record Reviewed As Context: `…/solution-revision-record.md` (SR-001..SR-003)
- Design Spec Reviewed As Context: `…/design-spec.md` (SR-003, `ba27a95bfb`)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001..FU-004), `evidence/IMP-*`
- Relevant Solution Revision IDs: `SR-002`, `SR-003`
- Design Review Report Reviewed As Context: `…/design-review-report.md` (ARCH-REV-003, Pass)
- Architecture Review Revision Record Reviewed As Context: `…/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-002`, `ARCH-REV-003`
- Implementation Handoff Reviewed As Context: `…/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `…/implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `…/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Trigger: implementation handoff from `/implementation_engineer`, 2026-12-03
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: `1`
- Diff reviewed: `162e9680ea..ce22b7819e` (source and tests outside `tickets/`). **Note:** the handoff names `ba27a95bfb` as the base. That is wrong: commits A (`bbdfa40194`) and B-Codex (`642ccda7d8`) come *before* `ba27a95bfb` in history. `ba27a95bfb..ce22b7819e` leaves them out. Downstream roles should use `162e9680ea` (the ARCH-REV-002 record commit) as the base of the implementation diff.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. About 24 source files with small deltas; the largest new source file has 94 effective lines. Risk stays High: A changes which setting names are secret, and B changes the failure lifecycle in four backends (it interrupts a Codex turn).

## Review Scope

- Changed implementation and behavior reviewed: BEH-A1, BEH-B1..B4 (with AC-B5 carriers), BEH-C1 (test only), BEH-D1, BEH-D2, BEH-E1. D.3 is not implemented (DEC-005 pending), which is correct.
- Files / areas reviewed:
  - Server: `server-setting-secret-names.ts`, `server-settings-service.ts`, `provider-relay-settings.ts`; `runtime-not-signed-in-error.ts`, `codex-account-sign-in.ts`, `codex-agent-runtime-strategy.ts`, `codex-sign-in-failure.ts`, `codex-thread-notification-handler.ts`, `codex-thread.ts`, `codex-thread-startup-gate.ts`, `codex-thread-lifecycle-event-converter.ts`; the Claude `output-events`, `content-block-processor`, `turn-tracker`, `session` and `event-converter`; `acp-agent-session-profile.ts`, `acp-session-launcher.ts`, `grok-build-session-profile.ts`; `agy-agent-run-backend-factory.ts`, `antigravity-cli-capability.ts`; `docs/modules/agent_execution.md`.
  - Tests: `codex-sign-in-failure.test.ts`, `server-setting-secret-names.test.ts`, the Claude, ACP, agy factory, capability and coordinator tests, the Claude live e2e expectation, `agent-package-folder-watcher.test.ts`.
  - Web: `NodeAccessNotice.vue`, the en and zh-CN `needsText`, `phoneConnectionWays.ts`, `phoneAccessStore.ts` and their specs; `isolatedBaselineEnv.json`, `launchEnvironment.node-test.mjs`; `docs/isolated-app-instances.md`.
- Explicit exclusions: D.3 (blocked); live checks (API/E2E); `tickets/` documents beyond what the review relies on.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes. Items A, B, C, D.1, D.2 and E are approved; DEC-008 and DEC-009 govern the start-failure text.
- Design-spec behavior map verified against the implementation: Yes. Each spine was traced in the code (below).
- Design review report and round confirmed: ARCH-REV-003 Pass (the SR-003 delta), on top of ARCH-REV-002.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none. D-1..D-4 are differences from the design's wording only; the behaviour is the designed one (see the material premise records).
- Remaining material ambiguity, if any: none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / Newly Discovered |
| --- | --- | --- | --- |
| BEH-A1 | Confirmed | `updateSetting` → `isSensitiveSettingName` (exact exemptions = imported constants, `server-setting-secret-names.ts`) → `normalizeSettingValueForPersistence` → registered `normalizeLoginToken{Runtimes,s}ForPersistence` → `config.set`. Listing (`getVisibleSettingKeys`) uses the same predicate. The startup parser and the save-time check share `findUnknownLoginTokenRuntime` and `unknownLoginTokenRuntimeMessage`. | — |
| BEH-B1 | Confirmed | Handler `ERROR`: `isReported` → drop; 401 `willRetry` for the active turn → `observeUnauthorized` → drop while `checking`. `CodexSignInFailure.check`: `readCodexAccountSignIn(thread.client)` → only `signedOut` with T still active → `reported` set synchronously → `await interrupt` (rejection logged) → emit one ERROR (`details`) → `markTurnFailed`. Every other reading → `passed`. `TURN_COMPLETED` and `thread/status/changed` error/failed are dropped for a reported T. The lifecycle converter passes `details` through. | — |
| BEH-B2 | Confirmed | `isClaudeNoCredential` (`is_api_error_message`/`is_error` + `api_error: "no_credential"` or "not logged in") gates both the text projection (`projectsText`; tool lifecycle still processed) and `resolveClaudeTurnTerminalError` → `RUNTIME_NOT_SIGNED_IN` + redacted `details`. `buildClaudeTurnTerminalErrorEvent(turnId, failure)` keeps today's shape for every other failure. "Invalid API key · Please run /login" still → `CLAUDE_RUNTIME_AUTHENTICATION_FAILED`. | — |
| BEH-B3 | Confirmed | `AcpSessionLauncher` outer catch: the missing-session rethrow comes first, then `sessionProfile.notSignedInStartError?.(error)` (Grok: `RequestError` -32000, `/^authentication required\b/i`) → `RuntimeNotSignedInStartError("grok", describeAcpError(error))`; DeepSeek has no hook. | — |
| BEH-B4 | Confirmed | `assertAvailable` (`createBackend` and `restoreBackend`): `AgyDiscoveryError` with `AGY_SIGN_IN_REQUIRED` → `RuntimeNotSignedInStartError("antigravity", null)`; other diagnostics are rethrown unchanged. Start `.catch` → `startRefusal`: `AgyStartupRefusedError` whose reason matches `isAgySignInRefusal` → the shared error with `error.reason`, else `lostSessionOr`. The text comes from `result.error` only; stderr is never used. | — |
| AC-B5 carriers | Confirmed | `RuntimeNotSignedInStartError extends AgentCreationError` with no `code` → `describeActivationFailure` returns the message unchanged (tested in the agy factory test and the coordinator test). | — |
| BEH-C1 | Confirmed | See the C notes under Structural Checks. | — |
| BEH-D1 | Confirmed | `NodeAccessNotice` passes `port` (`portOfBaseUrl(row.windowAddress)`). The notice shows only for a row with an access entry, whose `windowAddress` is that entry's `baseUrl` (`nodeListStore.ts` L87, `NodeRow.vue` L251). | — |
| BEH-D2 | Confirmed | `readNetworkFacts`: when the target runs in a container and the window is not the embedded one, the embedded node's network is read first → `thisComputerAddressesOf` → `recognizeNodeKind`; `hostNetwork` reuses that one read. | — |
| BEH-E1 | Confirmed | `CHROME_DEVEL_SANDBOX` added to `isolatedBaselineEnv.json`; node test updated; doc section matches the design's E outline. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-A1 | BEH-A1 | User | Node owner | Turn relay login tokens on | Settings / `updateServerSetting` | Normal | S-A | Saved and listed; bad values refused | requirements SCN-A1 | Supported Normal Scenario | Use |
| SCN-B1 | BEH-B1..B4 | User | Chat user | Get an answer | Send a message / start or restore a run | Normal | S-B1..S-B4 | One clear error | SD-B1..B5, IMP-03 live | Supported Normal Scenario | Use |
| SCN-B1-restore | BEH-B3 (D-3), BEH-B4 | User | Chat user | Reopen a saved Grok/Antigravity run while signed out | Restore on first message | Normal | `session/load` / `restoreBackend` → same mapping | Same error | `restoreBackend` calls `assertAvailable`; the launcher's catch also covers `session/load` | Supported Normal Scenario | Use |
| SCN-C1 | BEH-C1, C2 | Operational | Contributor | Green suite | `pnpm test:unit` | Normal | the test | Reliable pass; fails on a broken re-arm | IMP-C1a/b/c | Supported Normal Scenario | Use |
| SCN-D1 / SCN-D2 / SCN-E1 | BEH-D1, D2, E1 | User/Operational | Owner / contributor | as in the requirements | as in the requirements | Normal | S-D2, S-E | as in the requirements | requirements | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | `isAgySignInRefusal` also matches `authentication (required\|failed)` in `agy models` output, so such output now gives `AGY_SIGN_IN_REQUIRED` (and the shared not-signed-in start error) instead of `AGY_MODEL_DISCOVERY_FAILED` | Design "one matcher" (Ownership Map; ARCH-REV-003) | an `agy models` failure that prints "authentication failed" for a reason other than sign-in | Settings and the run start would say "not signed in" | No evidence that agy prints this wording for a non-sign-in cause; the design chose one matcher on purpose | Reject | — | A design decision that was reviewed; no supported scenario shows a wrong claim |
| CAND-02 | `RuntimeNotSignedInStartError` declares `readonly runtime`; nothing in src or tests reads it | Principle 7 | — | One unread public property; no behavioural effect | grep: no reader of `.runtime` on this error | Reject (as a finding) | — | Too small to route. Optional nit: drop `readonly` at the next touch. Recorded under Residual Risks for visibility only |
| CAND-03 | `CodexSignInFailure` replaces its state on the next turn's first 401, not on `turn/started` as the design says | S-B1 / design "Bounded Local Spines" | a new turn after a reported or passed turn | `isReported`/`isChecking` are keyed by turn ID, so another turn's events are never affected; late events of the old reported turn stay dropped, which is the intent | code L56–69; test "shows a 401 notice for another turn…" | Reject | — | Same behaviour as designed; simpler |
| CAND-04 | D.2 adds one request to the embedded node for every container node opened in Phone Setup outside the embedded window (also for a container on another computer); a failure of that request fails Phone Setup's load | SCN-D2; design accepted it (N-3) | Phone Setup on a remote container node | One extra local request; failure surface as before for `local_container` | handoff N-3, store L125–128 | Reject | — | Accepted in the design; the embedded node is local |
| CAND-05 | D.1 port is `''` when `windowAddress` is null | SCN-D1 | — | Not reachable: the notice needs an access entry, whose row always has `windowAddress = first.baseUrl` | `NodeRow.vue` L251, `nodeListStore.ts` L87/L93 | Reject (Not Reachable) | — | — |
| CAND-06 | Handoff names `ba27a95bfb` as the diff base, but commits A and B-Codex come before it | Handoff contract (downstream reuse of the range) | API/E2E or delivery using the stated range | They would miss A and the Codex part of B when they compute the change | `git log` (bbdfa40194, 642ccda7d8 < ba27a95bfb) | Reject (as a code finding) | — | A document inaccuracy; corrected in this report's meta and the handoff message to API/E2E |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | Implementation follows the assessment: the rule moved out of `server-settings-service.ts`; the startup wait moved to the gate module; `codex-thread.ts` 497 → 475 | — |
| Matches approved behavior-defining supplements | Pass | No behavior-defining supplements; the evidence-based recordings are used as test fixtures (`CLAUDE_NO_CREDENTIAL_FRAMES`, SD-B4/B5 shapes) | — |
| Data-flow spine inventory preserved | Pass | S-A, S-B1..S-B4, S-D2 and S-E are traced in the code above; S-B1 order: `reported` → `await interrupt` → emit → `markTurnFailed` (L85–105) | — |
| Ownership boundary preservation | Pass | Text owner `runtime-not-signed-in-error.ts`; `account/read` interpretation `codex-account-sign-in.ts` (strategy + thread); Grok recognition stays in the Grok profile (the generic launcher names no runtime, D-2); the agy matcher in the capability; relay values in `provider-relay-settings.ts` | — |
| Off-spine concern clarity | Pass | Logging: one line per classification with run ID and turn; no URL, token or stderr | — |
| Existing capability reuse | Pass | Reuses `normalizeForPersistence`, the run ERROR `details` key, `CodexThread.interrupt`/`markTurnFailed`, the ACP profile hooks, `AgyStartupRefusedError`/`AgyDiscoveryError`, `describeAcpError`, `/remote-access/network`, `portOfBaseUrl` | — |
| Reusable owned structures | Pass | One shared per-value check (`findUnknownLoginTokenRuntime`) and message for save time and startup | — |
| Shared-structure tightness | Pass | `ClaudeTurnFailure` gains one optional `details`; the start error is its own class with no `code` | — |
| Repeated coordination ownership | Pass | Not-signed-in wording composed in one place; no backend composes it | — |
| Empty indirection check | Pass | `CodexSignInFailure` owns per-turn state and the sequence; `readCodexAccountSignIn` combines a request with its interpretation and has two callers; the `notSignedInStartError` hook is a profile question (a port where runtimes really differ) | — |
| Separation of concerns / file responsibility | Pass | Each new file has one concern; no file grows past its concern | — |
| Ownership-driven dependency check | Pass | backends → `agent-execution/domain`; domain → `errors.ts` only; `services/server-setting-secret-names.ts` → relay settings constants (an existing direction); `CodexSignInFailure` ↔ `CodexThread` back reference through a `Pick<>` (thread supplies mechanisms, the failure owner drives the sequence; ARCH-REV-003) | — |
| Visible dependencies check | Pass | The emitter closure and thread are given at construction (`codex-thread.ts` L96); no new lookup; no `?.… ?? fallback` decides behavior (the optional ACP hook is a per-profile capability, absent = not applicable, as `isMissingSession` precedent) | — |
| Authoritative Boundary Rule | Pass | The handler talks to `codexThread.signInFailure`; `emitLocalDerivedEvent` stays private | — |
| File placement | Pass | All files in existing folders | — |
| Flat-vs-over-split layout | Pass | — | — |
| Interface boundary clarity | Pass — deviation recorded, reason holds | D-2: `notSignedInStartError?(error): RuntimeNotSignedInStartError \| null` instead of `isSignInRequired?(error): boolean`. Reason (handoff "Deviations"): the profile builds the error so the generic launcher never names "grok". It holds: one decision point, the runtime word stays in the Grok profile | — |
| Naming quality / one vocabulary | Pass | `RUNTIME_NOT_SIGNED_IN`, "signed in", display names from the Agent Runtimes page; `thisComputerAddressesOf` matches the design's wording | — |
| No unjustified duplication | Pass | The old Codex strategy body is replaced by the shared reader; the startup message is reused | — |
| Patch-on-patch complexity | Pass | Single-pass changes, one commit per step | — |
| Dead code removed in touched files | Pass | `STARTUP_READY_TIMEOUT_MS` and the inline rule moved (not copied); the counted waits are gone; `"not logged in"` left the auth-marker list because the predicate owns it now. Nit CAND-02 (unread `readonly runtime`) is not routed | — |
| Test scenarios and assertions clear and requirement-aligned | Pass | Codex: signed out, interrupt in flight, interrupt rejects, transient signed-in 401, failed read, `notRequired`, turn ended before reading, other turn, all three producers dropped. Claude: both fixtures, invalid API key kept, mention-only reply. Grok: `new` and `load`. agy: availability check on new and restore, other diagnostics kept, start refusal on new and restore, no URL. A: AC-A1/AC-A2 including near misses | — |
| Test fixtures/helpers reusable, structure coherent | Pass | `claude-auth-marker-result-frames.ts` shared by unit and e2e. Watcher: the block-local `until` (setImmediate polling under a 4 s `Date.now()` bound, labelled, never moves the fake clock) and the `queuedWorkDone` sentinel. Verified against the watcher: `serial()` chains every operation, and a sync of the same unchanged root (WATCHING with the same identity, or FOLDER_MISSING with the folder still absent) does nothing, so it settles after the queued work and changes no observable. `whenReady` is used only where every watch is ready or no root is left | — |
| No stale / duplicated / compatibility-only tests | Pass | The Claude e2e expectation and the agy signed-out case were updated, not duplicated | — |
| API/E2E readiness | Pass | Live checks left are named (AC-B1/B3/B4/B6, AC-D1, AC-D2a, AC-E1) with safe methods (throwaway `CODEX_HOME`; disposable container for Grok/agy; never docker-8001/8002) | — |

## Source File Size And Structure Audit (If Applicable)

Effective non-empty lines, base `162e9680ea` → head `ce22b7819e`.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `claude-session.ts` | 484 | 484 | Pass | Pass | Pass | Pass | — | — |
| `codex-thread.ts` | 497 | 475 | Pass (shrinks) | Pass | Pass | Pass | — | — |
| `server-settings-service.ts` | 469 | 469 | Pass | Pass | Pass | Pass | — | — |
| `claude-session-event-converter.ts` | 467 | 468 | Pass | Pass | Pass | Pass | — | — |
| `claude-turn-tracker.ts` | 368 | 369 | Pass | Pass | Pass | Pass | — | — |
| `phoneAccessStore.ts` | 353 | 357 | Pass | Pass | Pass | Pass | — | — |
| `acp-session-launcher.ts` | 219 | 221 | Pass | Pass | Pass | Pass | — | — |
| `codex-thread-notification-handler.ts` | 186 | 210 | Pass | Pass | Pass | Pass | — | — |
| `agy-agent-run-backend-factory.ts` | 174 | 189 | Pass | Pass | Pass | Pass | — | — |
| `phoneConnectionWays.ts` | 168 | 183 | Pass | Pass | Pass | Pass | — | — |
| `claude-session-output-events.ts` | 102 | 129 | Pass | Pass | Pass | Pass | — | — |
| `codex-sign-in-failure.ts` (new) | 0 | 94 | Pass | Pass | Pass | Pass | — | — |
| `codex-thread-startup-gate.ts` | 37 | 63 | Pass | Pass | Pass | Pass | — | — |
| others (`antigravity-cli-capability`, `provider-relay-settings`, Grok profile, ACP profile, `NodeAccessNotice.vue`, lifecycle converter, content-block processor, strategy, 3 new small files) | ≤138 | ≤138 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention | Pass | The old no-login codes/texts are replaced for the no-login case only, as designed |
| Dead code removed in touched files | Pass | CAND-02 nit only |
| Persisted-data decision followed | Pass | `Not Affected`; two plain settings stored through the existing path |
| No version-specific dual reads/writes | Pass | The Claude predicate reads `api_error` or the text: two CLI versions that are both in use, both producing today's output (D-1), not an old stored schema |
| Transition mechanics | Pass | N/A |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change.
- Why: a new run error code and the start-failure text; a new contributor method for the sandbox.
- Files: `autobyteus-server-ts/docs/modules/agent_execution.md` (accurate to the code), `docs/isolated-app-instances.md` (matches the design's E outline). Release-note lines for the visible texts (CON-004) are for delivery's merge plan.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV S-B1 ordering (`reported` before `await interrupt`) | Confirmed | `codex-sign-in-failure.ts` L85–105; test "drops a turn end Codex sends while the interrupt is in flight" |
| P-001 (Codex answers the interrupt with `failed` or `interrupted`) | Confirmed | Both are dropped by the reported-turn check in `TURN_COMPLETED` |

Design-wording deviations D-1..D-4, checked one at a time:

- **D-1 (Claude marker):** the deviation is needed. With the design's markers, "Please run /login" would classify "Invalid API key · Please run /login" as not signed in and break AC-B2's preserved behaviour. The predicate (`no_credential` or "not logged in", only on an error result or an API-error message) keeps AC-B2; it is tested with both CLI fixtures and with a mention-only reply. Confirmed.
- **D-2 (Grok hook shape):** checked under Interface boundary clarity; the reason holds. Confirmed.
- **D-3 (Grok on `session/load`):** restoring a saved Grok run while signed out is a supported normal scenario (SCN-B1-restore). Antigravity's `restoreBackend` already gets the same mapping through `assertAvailable`, so the two runtimes now behave the same. The missing-session rethrow still comes first. Confirmed.
- **D-4 (plain `unauthorized`):** this is one of the protocol's documented `codexErrorInfo` forms. It only starts the account read; the claim still needs an explicit `signedOut` (REQ-B2). Confirmed.

## Review Scorecard (Mandatory)

- Overall score: `9.5/10` (simple average 9.48)

| Priority | Category | Score | Why This Score | What Is Weak | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | Each spine traces in call order in the code; S-B1 has one driver | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | One owner per concern (text, account reading, matcher, relay values, no-credential predicate); private emitter kept private | The `CodexSignInFailure` ↔ `CodexThread` back reference (accepted by ARCH-REV-003, narrowed by `Pick<>`) | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | Narrow signatures; D-2 makes the hook more self-contained | Hook returns an error object rather than a predicate (recorded, reasoned) | — |
| 4 | Separation of Concerns and File Placement | 9.5 | Two over-pressure files shrink or hold; new files small and placed with their owners | — | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.5 | One optional field; no wire change beyond the existing `details` key | — | — |
| 6 | Naming Quality and Local Readability | 9.4 | Clear names and comments that cite the evidence | `readonly runtime` with no reader (CAND-02) | Drop `readonly` at a later touch |
| 7 | API/E2E Readiness | 9.5 | Live checks and their safe methods are named; unit coverage at the boundary the user reads | Live AC-B1/B3/B4 still open (by design, for API/E2E) | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | Preserved behaviours kept (invalid API key, other diagnostics, transient 401, lost session); IMP-03 live Claude pass | Codex wording/shape on upgrade (recorded risk, recorded payloads) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Clean replacement of the no-login handling | — | — |
| 10 | Cleanup Completeness | 9.3 | Moved code is not duplicated; counted waits removed | CAND-02 nit | — |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. (FU-004, recorded by implementation, was checked: it is pre-existing and was already sent as urgent.)

## Classification

N/A (Pass).

## Recommended Recipient

- API/E2E (`get_handoff_rules`, primary pass rule); implementation is informed.

## Residual Risks

- Runtime wording or shape changes (Codex `codexErrorInfo`, Claude text on older CLIs, Grok's -32000 message, agy wording): an unrecognised form keeps today's errors. Recorded payloads cover the current forms.
- `isAgySignInRefusal`'s added alternative also applies to `agy models` output (CAND-01, by design).
- Use base `162e9680ea`, not `ba27a95bfb`, when computing this ticket's change (CAND-06).
- Nit: `RuntimeNotSignedInStartError.runtime` has no reader (CAND-02).

## Latest Authoritative Result

**Superseded by CRR-002, below.** The CRR-001 result was:

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5/10; every category ≥ 9.3
- Failure Origin: N/A
- Recommended Recipient: API/E2E

### CRR-003 (current)

- Review Decision: `Pass`. Implementation Review, round 2 (Full Re-Audit, limited to the delta). CR-001 resolved. 9.5/10, every category ≥ 9.3. Next recipient: API/E2E. See the top section.

### CRR-002 (superseded by CRR-003)

- Review Decision: `Fail` (failure origin found)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`. API-07b is a supported normal scenario of AC-B5 and AC-B6.
- Material-Premise Gate: `Pass`
- Score Summary: CRR-001 scorecard with categories 7 → 9.0 and 8 → 8.5 (CR-001)
- Failure Origin: `Design Impact`. The design did not trace the delegation-admission entry form, where Antigravity's runtime availability refuses with the fixed diagnostic before activation. Source review (CRR-001) and architecture review missed the same form.
- Recommended Recipient: Solution Designer
- Notes: live checks left for API/E2E are AC-B1/B3/B4/B6, AC-D1, AC-D2a and AC-E1, plus the server E2E suite and the phone probe per TESTING.md. Antigravity and Grok only in a disposable container. Never docker-8001/8002 or the running app.
