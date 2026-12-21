# Implementation Handoff: Key Vault (autobyteus-779, part 2)

**IR-007 · DR-001 Local Fix ready for independent source review, Large / High.** Requested merge `08ec816f3a`, source through `5a3af08238`, integrated checks at `091fc694a7` on personal `6aebb86d93`. Build, type, repository and selected overlap checks pass. No delivery sign-off or release.

## Upstream Artifact Package

- Ticket files: [requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md), [data contract C1–C13](data-contract.md).
- Architecture review selected: [review](design-review-report.md), [revision record](architecture-review-revision-record.md), ARCH-REV-003 Pass for SR-029. SR-030/031 and DEC-042 separate release and real-key handling. ARCH-REV-004–006 reviewed SR-032–034 after CR-005; ARCH-REV-006 Pass at `2171debf16` (AR-013). Release held: no release without the founder’s word.
- Product Design revision 20 (`915ede80`, accepted files integrated at `44d4652f`): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/vault-settings-779/{ui-ux-spec.md,ui-copy.md}`.
- Rework: [code review](code-review-report.md) and [code review history](code-review-revision-record.md), CRR-001 Fail (`f362e96c8e`), CR-001–004. [Implementation revisions](implementation-revision-record.md), IR-002 passed CRR-002 (`ff5de9e28c`, 9.95, CR-004 Low retained). [API/E2E](api-e2e-execution-coverage-report.md) and [record](api-e2e-revision-record.md): API-REV-001 Fail, API-F01, API-04g/h. CRR-003 (`a9d72ae6f6`) classified CR-005 as Design Impact. IMP-24 returned IR-003 to design. IR-004 after SR-035 (6a38f536dd, d283521631); ARCH-REV-007 Pass 9.95, AR-014 Low (route 5318b8f813). DR: N/A.
- IR-005: CRR-004 Pass 10/10 (`c4731c8965`, CR-004/005 resolved); API-REV-002 (`492b7a0797`) resolved API-F01 but failed on API-F02 (API-08h–08h4, Grok 2.0.25). CRR-005 (`e19eb426a0`) CR-006 → PRE-001, satisfied upstream by autobyteus-882. Solution Designer requested the base refresh (`bea9be9978`). Approved behavior and design unchanged. No new SR, ARCH-REV or DR.
- IR-006: CRR-006 Pass 10/10 (`3a2186ba07`). API-REV-003 (`c3927930b0`) resolved API-F02 but failed on API-F03 (API-03f/g, `dd3105ac9e`). CRR-007 (`08d5fda4ca`) CR-007 Design Impact → SR-036 (`73b7a9d293`), ARCH-REV-008 Pass 9.9, AR-014/015 Low; C12 clarification `d6089a39b2`. Approved behavior unchanged. DR: N/A.
- Current IR-007: [Delivery report](release-deployment-report.md) and [DR-001](delivery-revision-record.md), Local Fix at initial integration. CRR-008 Pass 10/10 (`17e68a5119`, CR-007 resolved). API-REV-004 verified MCP next use, API-REV-005/006 Pass for beta scope (96%). [Test review](api-e2e-test-review-report.md): CRR-009 TR-001–004 corrected by `4f47aebf99`; CRR-010 Pass `270bf036a7` before integration. No new SR or ARCH-REV (SR-036 / ARCH-REV-008). No requirement change.

## Current Implementation Summary

Keys replaces three provider write paths with one labelled keyring owner and selects keys per run. Sharing adds a read-only HTTPS client identity, a per-node vault choice and per-keyring overrides. Both the server and direct TS test clients use that transport. Settings, runtime launch and turn failures now use the same choice. Earlier test folders are not a runtime fallback.

IR-002 corrects C8 physical path comparison and the Vertex AI Search guidance. It also brings launch/relay fixtures and the catalog up to date; see IR-002 in the revision record. No change of intended behavior, boundary, persistence decision or routing; no new rendered surface. IMP-04/08 remain applicable.

IR-003 implements the reviewed C11 split for UC-003/008/009, REQ-003/017, AC-002/006. `AgentTurnFailures` logs the original text through provider-secret redaction; the failed turn, its record, diagnostic and terminal errors, and native error answer get the owner text. The application sees only provider and owner action from `ts/secrets/key-problem.ts`. Strict ERROR contracts, projection and parser pass the optional problem; no new SDK fields or migration. The single-agent observer pairs a native error answer with its own turn end; the team listener still treats diagnostics as failures. No change to the status policy. CR-004's repeated “like” removed.

### IR-007: DR-001 base refresh

No runtime policy changed. Diff the resolution against `025f67cc5c`, not just the incoming branch. Four shared paths under `autobyteus-server-ts`:

| File | Integrated decision |
| --- | --- |
| `src/credential-proxy/provider-relays/provider-relay-access.ts` (only conflict) | Keep the exported `ProviderRelayRunAccess` used by shared run preparation and Codex conversation setup, including `keyId: string \| null`. A local grant carries the ID of the key selected for that run; a paired node gets null and never asks for a local key. Keep the node/discovery grant separate. As in 145, keep route and status aliases file-local. Use only the ticket's extended status: signedIn, signedOut with detail or unknown with detail, null for direct sign-in. No two-state duplicate. |
| `src/credential-proxy/provider-relays/provider-relay-refusals.ts` | Automatic: remove unused RelayReplyMarker, keep the ticket's removal of the earlier missing-key text; C11 remains the source of the explanation. |
| `src/credential-proxy/provider-relays/provider-relays.ts` | Automatic: local stream reader kind, credential source and origin mapper; retain the vault-specific route with key-problem text. No other file imports the ticket's VaultKeyRoute, so the follow-up keeps it local. It still narrows the API-key route. |
| `tests/architecture/others/application-database-opens.test.ts` | Automatic: keep 144's whole-tree timeout on the server scan and the ticket's deletion of the editable test-vault writer exemption. Remove the orphan comment. Real open exclusions and storage-owner assertion unchanged. |

`08ec816f3a` is the requested merge. `5a3af08238` finishes the two cleanups above and pins the missing vs unavailable result and paired null identity in `tests/unit/credential-proxy/provider-relays.test.ts`. The later base-only documentation advance and two ticket records leave the tested source identical. No new architecture decision or approval. No deploy, live provider, operator vault or temporary sharing node access.

### IR-006: next use of a saved MCP server (SR-036)

1. Under the existing write lock, `mcp-server-management/services/mcp-config-service.ts:saveDraft` commits the file/cache, publishes the new core config and unregisters disabled tools. Before awaiting obsolete-secret removal it detaches and closes the saved server's gateway instance. This covers `replaceSecret` (Others) and `configureMcpServer` (MCP page), even a plain-field edit. Failed writes leave the active instance intact.
2. The service and `mcp-gateway/mcp-gateway-tool-executor.ts` import the one scope ID from `mcp-gateway/mcp-gateway-scope.ts`. No dependency on the executor from configuration, no old export. `autobyteus-ts/src/tools/mcp/server-instance-manager.ts:closeServerInstance` removes just that entry before it waits. Concurrent use starts a fresh instance; a failed close is logged, not reattached or reported as a failed save. Single-server and whole-run cleanup use the same close/log operation.
3. **AR-015**: an active native run retains its own instance, a new native run uses the new value, and every gateway caller takes the new value on the next call without rediscovery. Saving interrupts an in-flight call. IMP-34 also showed a close during first connection could leave a late session executing on the old instance. `autobyteus-ts/src/tools/mcp/server/base-managed-mcp-server.ts:connect` now sends that session through its existing cleanup, rejects the call and keeps CLOSED. No application, integration-token, storage-format or renderer changes. **AR-014** already implemented and listed under IR-004, verified unchanged in `application-platform/execution/application-execution-scope.ts:mapInputDisposition`.

### IR-005: bring autobyteus-882 into the ticket (PRE-001)

Merged `02ef7b30b0` into `bea9be9978` as `08450c177b`. Verified both parents and ancestry of `7d95038b99`. The branch, not `personal`, moved. No parallel readiness implementation. Production and test paths below are relative to `autobyteus-server-ts/`.

| Hand resolution | What the merged code does |
| --- | --- |
| `src/credential-proxy/credential-proxy-local-server.ts` | Kept the incoming private route type and moved config import. Integrations remain nullable for relay-only hosts; register `/r/` only with integration dependencies, and always register `/relay/`. |
| `src/runtime-management/grok/grok-build-launch-profile.ts` | Kept the incoming non-leader stdio launch. Model and effort belong to session options, not CLI arguments. Kept `runtimeKind: "grok_build", hasOwnSignIn: true`, relay environment and credential selection. Removed obsolete comments about model arguments and session instructions. |
| `tests/unit/runtime-management/grok/grok-build-launch-profile.test.ts` | Assert the current sign-in capability and exact argument list for both the ordinary launch and the xAI pass case. Keep discovery and both credential-kind cases. |
| `tests/unit/agent-execution/backends/deepseek-harness/deepseek-harness-acp-run.test.ts` | Kept the run ID and relay grant including the selected key ID. No model or effort fields on the process request. The test still checks the model and effort sent as ACP config options. |

The automatic merge of `src/agent-execution/backends/acp/session/acp-session-launcher.ts` keeps `prepareRunProviderRelay` before launch. The incoming launcher arms the AutoByteus tool-list observer before the process starts and awaits the read after session setup; it does not depend on the missing Grok status notice. DeepSeek does not opt into this wait. The merged discovery and launch profiles both use the node’s key route.

The first server build found a fifth, non-textual collision. Base cleanup made the unused `PassHolder` type private, but `provider-relay-proxy-routes.ts:forwardWithVaultKey` needs the union of run and node holders. `58b7928b5c` exports that existing union in `src/credential-proxy/run-pass-registry.ts` and adds the combined scripted handshake case to `tests/unit/agent-execution/backends/acp/acp-agent-run-backend-factory.test.ts`. No new production logic. The test checks a synthetic relay grant, Grok’s launch parameters and observation around the tool-list read; it is **not** a real Grok turn.

### IR-004: refused starts, inputs and restore (SR-035)

IR-003’s [IMP-24](evidence/IMP-24-start-gap.log) showed that a Team member need not start until **after** the binding is attached. It can return a rejection and publish a readiness error before there is an AgentRun. Also, reopen before input or Continue copied a relay error into RUN_NOT_RESTORED. Neither failure passed through the binding launch catch. SR-035 resolves this without changing activation timing. [IMP-25](evidence/IMP-25-refusals.log) reruns both cases. The internal rejection now carries owner text and structure; the caller at the application host, the failed binding and the event see only the application text.

IR-004 source map (`5427587427`, `c664113f97`, all server paths under `autobyteus-server-ts/src/` unless noted):

| Where | Implementation |
| --- | --- |
| Problem on an error | `autobyteus-ts/src/secrets/key-problem.ts` finds a validated problem on the error itself, nested causes or AggregateError members, visiting each object once. No inference from text. `credential-proxy/provider-relays/{provider-relay-access,provider-relays}.ts` use the same lookup for the relay exception and owner message. |
| Member start | `agent-collaboration/execution/backends/configured-agent-execution-{support,handle}.ts`: describeActivationFailure, startForInput, postMessage and reserveInput keep the owner's full text and problem. Internal refusal types: `agent-execution/domain/agent-operation-result.ts` and `agent-execution/input/agent-run-input-contract.ts`. |
| Member readiness | `agent-collaboration/execution/domain/collaboration-agent-execution-event.ts` and `events/collaboration-agent-presentation-event-adapter.ts` carry the problem from readiness_failure into ERROR. The IR-003 Team listener projects it before RUN_FAILED and lastErrorMessage; no extra failure event. |
| Internal disposition **AR-014** | `application-platform/execution/application-execution-scope-contracts.ts` and `application-execution-scope.ts:mapInputDisposition` preserve keyProblem on both agents’ and teams’ REJECTED inputs. `agent-collaboration/execution/services/root-restore-admission.ts` retains it for returned root restore refusals; the scope sets the refusal as the error’s cause. Ordinary damaged-state and admission errors keep their existing messages. |
| Continue and switch | `agent-collaboration/execution/domain/agent-runtime-switch-request.ts` and `services/failed-turn-continuation.ts` pass it through noticePostOutcomeOf and not_accepted. `agent-team-execution/services/team-member-runtime-switch.ts` passes it through a failed stop or commit. Same claims, recovery and switch policy. |
| Application boundary, under `application-orchestration/services/` | `application-run-errors.ts` uses applicationErrorText for stored failure details and thrown key errors; no exception cause or problem object crosses the boundary. Ordinary thrown errors retain identity. `application-run-binding-launch-service.ts` handles agent and Team creation, `application-orchestration-host-service.ts:requireAcceptedInput` handles returned rejections and exceptions on both initial and addressed inputs for each. |
| Continuation, same folder | `application-run-binding-continuation-service.ts` keeps RUN_NOT_RESTORED with safe text before input or Continue, and projects rejected continuation and member switch reasons and thrown key errors. |
| State, same folder | `application-run-control-service.ts` (Stop lastFailure), `application-orchestration-recovery-service.ts` (orphan transition and recovery detail), `application-reentry-service.ts` (quarantine including secondary failures). No SDK field, persistence schema, migration or historical data rewrite. |

## Routing Classification

- **Large / High confirmed**, design “Task Size And Architectural Risk.” Shared TS, server, standalone app host, web, desktop launch and presentation contract changes include persisted user data, authentication, process boundaries and network admission.
- Route now: **Code Reviewer** for IR-007 DR-001 merge intersection and local delta; API/E2E evaluates only affected evidence after review. Direct-route self-review N/A.

## Reviewed Behavior Implementation Trace

Paths rooted at `autobyteus-server-ts/src/` unless prefixed TS (`autobyteus-ts/src/`) or web (`autobyteus-web/`). Results below describe production code, not API/E2E acceptance.

| UC | Approved behavior | Implemented path | Evidence / limits |
| --- | --- | --- | --- |
| 001 | One Key Vault page; no login tokens | web `pages/settings.vue` → `components/settings/vault/VaultManager.vue` → `stores/keyVaultStore.ts` → `services/keyVaultApi.ts` → `api/rest/vault/key-vault-routes.ts` → `key-vault/key-vault.ts` | IMP-03,04,07; C13 health states, no values in the list |
| 002, 004 | Label, add, rename, replace, remove | `KeyVault` → `secret-management/keyrings/{node-keyrings,own-keyrings,keyring-index}.ts` → `entries/vault-entries.ts`; Qwen probes the pair before write; first active Gemini/search choice through its service | IMP-01,11: refused pair unchanged; no implicit selection on removal; same-tick changes invalidate cache |
| 003 | Choose locally or follow; keep a running run's choice | `NodeKeyrings.use` → C1 or C2; `secret-management/run-keys.ts` shared across lookups, released on stop; TS `llm/api/provider-client.ts`, `llm/base.ts`, `llm/errors/refused-api-key.ts` → note refusal | IMP-01,04,06,11; live Continue matrix open |
| 005, 006, 010 | Enable sharing; create, rename and revoke access; last use | `VaultSharingTab` → `KeyVault` → `secret-management/sharing/vault-sharing{,-file}.ts`; `node-https/`, `api/security/node-access-gate.ts`, `api/rest/vault/shared-vault-routes.ts` | IMP-06–08,11; one-time display, hash, permission for list/read only |
| 007 | Connect/change/disconnect after verification | `NodeKeyrings` → TS `secrets/{vault-access-key,shared-vault-https,shared-vault-client}.ts` → `vault-connection-store.ts`; page refresh persists changed node name in order with choices/disconnect | IMP-06,08,11; verified socket, failed change not saved |
| 008, 009 | Shared reads, bounded outage cache and explicit key problem | `SecretManagementService` → `NodeKeyrings` → `SharedVaultClient`; memory-only 60 s / 30 s / 24 h; TS `secrets/key-problem.ts` → `agent-execution/.../agent-turn-failures.ts`, presentation contract, history replay and web `TurnFailureSegment.vue` | IMP-01,03,06,21,22; IR-003 adds application projector, both conversation versions, agent/team lifecycle listeners and binding launch. IR-004 covers lazy start/reopen, Continue and stored errors (IMP-25–27); API-F01 resolved in API-REV-002 |
| 011, 012 | Removed by DEC-032/003 | No copy-to-vault or company-vault feature | Not applicable |
| 013 | Address-selected tests | TS `secrets/test-shared-vault.ts`, `provider-api-key-resolver.ts`, server `secret-vault-source.ts`, `test-support/test-vault/`, launcher and Electron env. Local app DB stays; C8 source is fixed. File tools deny the access file and node certificate directory, even when created later under an aliased parent | IMP-09–11 synthetic only; IMP-41 scan, API-REV-006 for independent setup evidence |
| 014, 015 | Four runtime settings; relayed Antigravity | `credential-proxy/provider-relays/{runtime-auth-setting,provider-relay-access,provider-relay-proxy-routes}.ts` → `routeFor`, `agent-execution/backends/shared/run-provider-relay.ts`, runtime launch profiles, Codex thread reopen, Antigravity Gemini relay, `compositions/standalone-credential-proxy.ts`; web Agent Runtimes | IMP-01,03,04; address/pass instead of provider key. IR-005 PRE-001: Grok launch and pass, IMP-29–31. Grok API-08h-r3 passed in API-REV-003. IMP-39/40 preserve grants/status; beta-only exceptions below. |
| 016 | Preserve existing keys | Startup `app-data-migrations/migrations/label-saved-keys/` → `OwnKeyrings.labelSavedKeys` | C7 below, IMP-01,11 |
| 017, 018 | Preserve single-entry consumers and other relays | `SecretManagementService` → `VaultEntries` for MCP/app/integration, existing peer handler → `resolveForUse` per call for relay | IMP-01,10; full regression downstream |
| 019 | Others delegates to existing owners | `VaultOtherSecretsTab.vue` → `key-vault/other-secrets.ts` → application, MCP, integration services | IMP-03/04; MCP save → gateway-only refresh, IMP-34–36; API-03f-r4 confirmed next use |
| 020 | Responsive navigation and Settings layout | web `pages/settings.vue`, `composables/settings/`, shared styles, `VaultSideMenu` and adjacent Settings pages; REQ-020/021 | IMP-03,04,07,08; limitations below |
| All | REQ-022 beta | Delivery only after merge and release gates | Open, not an implementation action |

Scope Guardrail: **Yes**. Key files and areas above. Base integrated into the ticket only. No live credential handling, API/E2E authoring, target-branch change, deployment or release in this round.

## Task Design Health Assessment Implementation Check

- Larger Requirement; Duplicated Policy Or Coordination; **Refactor Needed Now**. Matched: Yes. The atomic key-and-facts writer, shared provider route decision, one launch form for key access and removal of the repeated relayed-kind list address the four specified issues. Design Impact: N/A.

## Legacy / Compatibility Removal Check

- IR-007: one status type, no compatibility export. Only type visibility changed in the three production overlaps. No new persisted data or schema transition. Largest manually changed source: 248 nonempty lines; no size exception.

- IR-006: removed the old executor export. The TS manager shares the close path for one or all detached instances. Largest changed production file: 423 nonempty lines (`mcp-config-service.ts`), largest source delta 32 lines. No persisted-data change or fallback.

- No compatibility wrappers, dual readers or legacy behavior left in production. Removed old provider mutations/forms, old settings outside the migration, folder test reader, writer, CLI and edit flag. No personal files removed. Stale E2E **callers** are listed below, not supported product paths.
- Dead code removed in touched paths; no additional off-ticket follow-up identified (existing FU-001–004 stand). Shared structures kept separate (owner, connection, shared summaries, secret values, run access). Shared principles reapplied; no principle exception.
- Size check against `b2d014b1be` (nonempty source, excluding generated/dist/tests/tickets): no changed source >500. >220 churn reviewed: `KeyVault` commands split from request validation/probes, Others, TLS and storage; `OwnKeyrings` separated from index format/entry I/O; web `keyVaultStore` coordinates a page, with transport/types and tab rendering separate; `AboutSettingsManager.vue` shrank, mostly reindent (15+/21− ignoring whitespace).

## Persisted Data Transition Check

**Migration Required**, C7 and design “Migration Plan.” `20261220_label_saved_keys` follows `20261216_remove_old_model_routing_logs` in the registry and released order. Claude explicit API-key mode first, then an encrypted index over existing entries (Default, in use, original entry IDs, Qwen/Vertex facts), then settings cleanup. No Prisma migration or old-form service read. On failure startup records it, retries and without an index reports KEY_INDEX_MISSING. IMP-01/11: empty/existing entries, two Gemini modes, write failure, retries, unchanged encrypted entries. No transition deviation. C2 data stays encrypted locally; no shared values on disk. A downgrade does not see new keys or selections; a key first added in the old build after indexing is not reimported automatically. Recheck migration date/order against the integrated base before release.

## Important Assumptions, Known Risks And Environment

- Local macOS, Node 22.23.1. Checks used synthetic data, isolated HOME and loopback; no founder account or live vault. The selector is the HTTPS address; root AGENTS.md (`7bbce1e8f0`) and TESTING.md reflect that. Do not use old folder commands. Delivery owns the remaining long-lived docs sync, not this merge fix.
- SSR/browser, SQLite, host launch, credential transport and persistence changed together. A local render and narrow checks do not substitute for independent review, post-merge gates, live providers or release testing. No confidence score or real-system pass claimed.
- Historical IMP-20 excess (+20 test diagnostics and six stale imports) cleared in API-05a/b after `893692109b`, before IR-003. IMP-28 is pre-merge; see IMP-29–33 for IR-005 at base `02ef7b30b0`. Generated untracked SDK, devkit and Brief Studio dist outputs are not source changes.

## Test Impact Plan

IR-007 addendum before the gates: the fetched target advanced to `6aebb86d93` after the requested merge. To check the actual integrated tree in strict mode, take this documentation-only advance (147: embeddings timing note and ticket archive). No code, tests, shared inputs, environment or overlaps with `5a3af08238`. Reuse the already built and tested code; run integrated gates on the combined head.

**IR-007 before resolving DR-001** (`025f67cc5c` + `150b52b217`, shared base `02ef7b30b0`; pending merge). Keep **Large / High**. Resolve only the type visibility conflict and check the siblings and the database scan. No new behavior. Compare the parent's 25 touched production modules with the resulting emit and declarations, not just the diff of the conflict. Four rerun groups under Checks Run.

- Catalog: `node-access` (relay, credentials, peer), `runtime-management` and `app-config` (status and launch readiness), `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `acp-runtime`, `antigravity-runtime`, `deepseek-runtime`, `grok-runtime` (route/launch), `llm-providers` (provider construction), `agent-runs`, `app-runtime` (agent launch, storage), `computers` (paired node), `agent-tools`, `mcp-and-tool-lists`, `orgs`, `collaboration` (imports affected by 145), `others` (nine architecture scans, including the combined database list). Check `projects` (146, unrelated gated timing suite). “Changes that reach other features”: check #3 and #10 for the grant and status consumers, not a change to the set of tools, shared construction, runtime registration or schema. The scan-timeout helper is used by those nine scans only. No developer input, build recipe, global list, fixture or other trigger for a blanket rerun.
- Searched all test layers for the 34 incoming narrowed/deleted names, run and discovery grants, VaultKeyRoute and the owner/module names. 30 candidate test/helper hits, including gated suites. No outside code callers of the 34; only shared run preparation and Codex conversation setup import ProviderRelayRunAccess. **Needs Update / Add**: pin the paired null keyId and unreadable status in the relay unit cases, remove the obsolete database-exclusion comment. **Still Valid**: all other hits and selected cases; 145 only removes unused surface and an uncalled wrapper, 144 bounds scans, no altered product expectations. No Replace or Stale / Remove. Retain the earlier unrelated groups' results. API/E2E owns any executable API/live decisions, no further provider calls.

**IR-006 before edits** (`d6089a39b2`, SR-036 / ARCH-REV-008, CRR-007 CR-007 / API-REV-003 API-F03, AC-019). Test catalog pick: `mcp-and-tool-lists` (both saves, gateway, shared scope, registration), `ts-tools` (managed connection and detach), `ts-agent` and `agent-runs` (per-agent cleanup), `node-access` (Others, secret resolver), `others` (ticket checks). “Changes that reach other features” #3: gateway reuse after save, not a change to tool exposure, constructor, status, storage, startup, schema or runtime registration. No other group changes from earlier rounds.
- Searched all tests/helpers including gated files for `McpServerInstanceManager|MCP_GATEWAY_EXECUTION_SCOPE_ID|mcp-gateway/default|mcp-gateway-tool-executor|McpConfigService|McpGatewayToolExecutor|saveDraft|replaceSecret|BaseManagedMcpServer|ServerState.CLOSED|closeServerInstance|cleanupMcpServerInstancesForAgent`. **Needs Update**: moved scope import in gateway routes integration and in `mcp-run-session-cleanup.e2e.test.ts` (E2E owner); no compatibility export. **Add**: real local STDIO in the existing secrets integration, starting with the failing API-03f sequence below the API boundary, then the MCP-page save, failure and scope isolation; manager detach/close and in-flight call cases (AR-015). Check close during connection as well as an established call.
- **Still Valid**: other config/provider/import, registrar, proxy, resolver, tool list and resource cleanup cases, including unchanged cleanup-only doubles in work-journal, memory and codex-runtime; task-search helper's string fixture naming McpConfigService. No Replace or Stale / Remove. Run the server group's unit and in-process integration files, MCP TS units and local integration fixtures, affected shutdown/resource, resolver and architecture checks. Reuse earlier unaffected coverage. API-03f and the broader executable checks stay with API/E2E. No renderer delta.

**IR-005 base refresh, before merge** (`bea9be9978` + requested `02ef7b30b0`, base `b2d014b1be`): CRR-005 CR-006 / API-REV-002 API-F02 / PRE-001. Preserve both the incoming autobyteus-882 tool-server startup and this ticket’s key selection and relay. No parallel readiness fix, rename or removal. Use the existing catalog groups, including the incoming Grok real-lines requirement: `node-access` (credential proxy and identity), `grok-runtime`, `deepseek-runtime`, `acp-runtime`, `runtime-management`, `agent-runs`, `mcp-and-tool-lists` and `agent-tools` (launch, transports, tool readiness), `skills`, `app-config`, `app-runtime`, `token-usage`, `settings` and `others` (overlap and architecture). Compared both path lists from the merge base: 17 overlaps, including the catalog. Owner search: credential-proxy-local-server / createCredentialProxyHost, Grok launch, capability, readiness, ACP launcher/profile, DeepSeek ACP, IntegrationConnectionService, AgentRunInputReservationResult and TokenUsageAnalyticsView, plus each side’s touched tests. Needs Update: Grok launch and DeepSeek ACP fixtures in the conflicts. Still Valid: the remaining selected tests, including incoming and ticket cases for changed owners; rerun at the intersections. Add only where no existing case exercises both changes. No tests to retire. Real CLIs on each supported line, provider and endpoint E2E remain with API/E2E per role and incoming TESTING.md.

Written on 2026-12-20, on commit `76164b693f`, before changing code.

IR-005 extension: initial preparation after merging caught a removed type export in `run-pass-registry.ts` (PassHolder). `PassHolder|RunPassRegistry|providerRelayAccessDouble` reaches 8 server units; include them in the proxy checks. No compatibility alias: the holder union is again used by a production route. Add a scripted ACP start check with both the Grok relay and tool-list read because the incoming factory test supplies no relay. Incoming real-versions E2E uses the replaced saveProviderApiKey mutation and old test source discriminator: Needs Update by API/E2E, not by implementation.

IR-003 delta plan, 2026-12-20 at `2171debf16`, before source edits. Catalog kinds 3 and 4: keep all turn-end groups below (`agent-runs`, `streaming`, `run-history`, `teams`, `orgs`, `collaboration`, `app-runtime`, `phone`, `conversation-view`); also `stream-contracts` (strict ERROR), `node-access` (relay start), `autobyteus-runtime` (401), `codex-runtime`, `grok-runtime`, `acp-runtime`, `claude-runtime`, `antigravity-runtime` (relay callers), `ts-other` (both texts), `ts-tools` (CR-004) and `others` (boundaries). No change to SDK, client rendering, model selection or usage accounting. Reuse unchanged coverage per TESTING; run affected units and narrow integrations. No rename/removal. 85 hits from the test-path search below for `AgentTurnFailures|LifecycleStatusEventTransformer|TeamAgentErrorDetails|AgentPresentationErrorDetails|CollaborationAgentPresentationAdapter|projectAgentPresentationMessage|AgentRunEventMessageMapper|agentPresentationErrorPayloadSchema|AgentRunCanonicalFailureObserver|ApplicationAgentStreamEventProjector|ApplicationAgentConversationMapper|ApplicationRunBindingLaunchService|prepareRunProviderRelay|ProviderRelayKeyMissingError|AgentCreationError|keyProblemText|VertexAISearchStrategy|AgentRunService|TeamRunService|subscribeToApplication|key_problem|AgentRunPresentationAdapter|observeTeamRunLifecycle|observeAgentRunLifecycle|projectAgentPresentation|TeamAgentEventAdapter|ApplicationRunObserverService|AgentPresentationEvent|AgentCreationError`.

| Test Path Or Case | Decision | Reason |
| --- | --- | --- |
| API-04h, stored-config-resume: own and connected | Still Valid | AC-002 reproduction on record; confirm with unit red/green, independent rerun by API/E2E |
| turn-failures, key-problem, lifecycle observation, presentation, application stream/history and launch | Needs Update | C11 diagnostic before failure, owner vs app, missing and rejected key; add listener → persisted failure coverage |
| Vertex strategy | Needs Update | CR-004: assert the words leading into the example |
| Other hits including token-usage setup, existing service construction, normal errors, peers, schemas and UI history | Still Valid | optional field; no change to ordinary failures, constructors in use or admission |

IR-003 plan extension: parser/DTO owner search (`validateCanonicalBoundary`, `parseServerMessage`, `ErrorPayload`, `toAgentProjectionMessage`) → streaming handler/server-row/team projection specs, add strict parser and adapter assertions, other frames still valid. At the launch check a member's first input reached a different path. Check `configured-agent-execution-handle`, `application-execution-scope`, `application-run-binding-continuation-service`, and the observer fixture in `application-key-problem` (`collaboration`, `app-runtime`, `teams`, `restart-resume`): ordinary refused input/reopen tests still valid; add throwaway C11 reproduction for the supported case before routing.

IR-004 plan at `8d6dcbc0de`, before edits. Catalog kinds 3 and 4: keep IR-003's groups, chiefly `app-runtime` (orchestration and scope), `collaboration` (member readiness), `teams`, `orgs`, `agent-runs`, `streaming`, `run-history`, `phone`, `conversation-view` (run and turn failures), `ts-other` (errors), `runtime-switch`, `restart-resume` (reopen/Continue), `app-pages`, `app-sdks` (application callers), `others` (boundary guards). Test-path search for `AgentOperationResult|ConfiguredAgentExecutionHandle|describeActivationFailure|CollaborationAgentExecutionEvent|CollaborationAgentPresentationEventAdapter|ApplicationExecution(InputDisposition|Scope)|mapInputDisposition|Application(Orchestration(Host|Recovery)|Reentry|Run(Binding(Continuation|Launch)|Control))Service|keyProblemOfError|keyProblemText|RUN_NOT_RESTORED|readiness_failure|continueMemberTurn|continueFailedTurn` found 47 hits; also traced `noticePostOutcomeOf`, `createApplicationConversationRuns` and `FailedTurnContinuation`. No removal/rename. Needs Update: key-problem, configured-agent-execution-handle, application-execution-scope, orchestration launch, input, continuation, stop, recovery, reentry fixtures. Add: first-input and attached-input refusals, restoration before input/Continue, nested causes and aggregate errors. Still Valid: existing ordinary errors/statuses, owner text, SDK response shapes, all other hits and prior unaffected coverage. Rerun IMP-24 before changes; after changes verify at the actual application boundary as the internal disposition now carries the problem (AR-014).

IR-004 follow-through: `restoreForInput|RootRestoreRefusal|unrestorableRoot|restoreTeamRunForInput` hits five tests in the same groups. A Team restore can return a refusal rather than throw. Add typed-cause cases in root-restore-admission and application-execution-scope; keep team and Org stream handlers' ordinary admission and damaged-state cases. Include team-member-runtime-switch and provider-relays regression checks.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `node-access` | secrets, credential proxy, relays, the request gate, new routes | — |
| `llm-providers` | provider key saves leave GraphQL; Qwen address; custom provider key | 3, 5 |
| `settings` | Settings pages, search configuration, server settings | 5 |
| `migrations` | new migration `label-saved-keys` | 6, 9 |
| `server-lifecycle` | startup order, listener, composition | 9 |
| `app-runtime` | standalone host gets the proxy; constructs run owners | 1, 9 |
| `app-config` | launch readiness follows runtime availability | 10 |
| `runtime-management` | `auth` of C9, sign-in state, capabilities | 10 |
| the seven `*-runtime` groups | launch forms, resume in Codex, availability | 3, 10 |
| `skills` | Codex thread configuration used to refresh workspace skills | 1, 3 |
| `extensions` | GitHub access rule names where a credential is saved | 3 |
| `app-pages` | application launch notices deep-link to Settings → Key Vault | 3, 10 |
| `ts-agent` | summary and output-limit test clients construct the provider handle | 3 |
| `ts-tools` | file-tool denials and Vertex AI Search serving config | 3, 6 |
| `context-files`, `user-files` | check unchanged file access and boundaries after changed protected storage paths | 6 |
| `agent-runs` | release of a run's keys, failed turns | 1, 4 |
| `streaming`, `run-history`, `teams`, `orgs`, `collaboration`, `phone`, `conversation-view` | `key_problem` through each hop | 4 |
| `stream-contracts` | strict `TURN_FAILED` schema gets an optional field | 3 |
| `agent-tools` | web search takes key and serving config from the vault | 3 |
| `mcp-and-tool-lists` | one secret of an MCP server saved from the Key Vault page | — |
| `projects`, `remote-collaboration` | startup e2e; relayed nodes | 9 |
| `ts-llm`, `ts-other` | provider clients, key resolver, shared vault client | 7 |
| `desktop-shell`, `build-release` | isolated launcher, launch marker, root scripts | 7 |
| `compaction`, `memory`, `restart-resume`, `computers` | the name search hits them: provider client tests, the turn failure record, live Claude runs | 4 |
| `agent-definitions`, `app-catalog`, `updates` | additional changed-owner hits in avatar, application reinstall and runtime rollback fixtures; unchanged behaviors | 1, 3 |
| `others` | reads the whole code base | — |

Unaffected areas in the original plan (IR-003/004 add runtime-switch and application SDK callers to impact analysis, not a feature change):

- No definition or package format, application SDK or installation-flow change: `agent-packages`, `app-sdks`.
- No change to navigation outside Settings, shell, updater or native packaging logic: `web-shell`, `ios-app`, `android-app`.
- No change to editor, run options, usage calculations, task scheduling, journals or memory sync: `composer`, `run-settings`, `runtime-switch`, `background-tasks`, `token-usage`, `work-journal`, `ts-memory`, `memory-sync`.
- No change to workspace, explorer, remote registration, terminal or messaging operations: `workspaces`, `file-explorer`, `remote-access`, `terminal`, `message-gateway`.

Search: `git grep -lE "<name>" -- ':!tickets' ':!*.md' ':!*/dist/*' ':!*/generated/*'`

| Name Or Owner | Tests Found |
| --- | --- |
| `CLAUDE_AGENT_SDK_AUTH_MODE` | 25: live Claude, computers, restart, run-events and model-routing e2e; `claude-sdk-client`, `-session-opening`, `-spawn-environment`, `relayed-launch-shapes`; two web live cases |
| `QWEN_BASE_URL` | `qwen-configuration-lifecycle-graphql`, `autobyteus-native-output-limit-live`, `app-config`, `llm-provider-service`, `qwen-provider-config` |
| `VERTEX_AI_SEARCH_SERVING_CONFIG` | `vertex-ai-search-strategy` |
| `saveProviderApiKey`, `setProviderApiKey` | 8 server e2e, 2 server unit, 4 web specs, 2 browser probes |
| `saveQwenConfiguration`, `qwenSetupStatus` | 1 server e2e, 2 server unit, 3 web specs |
| `saveGeminiAiStudio`, `saveGeminiVertexExpress` | `provider-secret-lifecycle-graphql`, `llm-provider`, `llmProviderConfigStore` |
| `whenRelayed`, `RELAYED_RUNTIME_KINDS` | `grok-build-launch-profile` |
| `edit-test-vault`, `pnpm test-vault`, `selectedTestVaultPaths` | 9 server tests, `provider-api-key-resolver` (ts), 5 launcher and desktop tests |
| `ProviderAPIKeyManager`, `WebSearchConfigurationCard` | 11 web specs |
| `new SecretManagementService`, `openReadOnlyTestVault` | 10 server tests |
| `clientPromise` | 12 `autobyteus-ts` tests, including two `ts-agent` cases |
| CRR-001 owner-hit search, IR-002 | `git grep -lE` for service, relay, thread, startup, gate and migration owners plus changed tests; reconstructed 121 + 24 candidates from CRR-001, reclassified the GitHub unit file and the two probes; compared with `pnpm test-catalog:files` and the full diff. |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `secret-vault-lifecycle`, the five integration tests that build `SecretManagementService` | `node-access`, `app-config`, `mcp-and-tool-lists` | Needs Update | REQ-018 | built from `VaultEntries` and `NodeKeyrings` |
| `provider-secret-lifecycle-graphql`, `server-restart-secret-lifecycle`, `qwen-configuration-lifecycle-graphql` | `node-access`, `llm-providers` | Replace | REQ-001, 002 | keys are saved through `/rest/vault` |
| the other e2e that call `saveProviderApiKey` | own groups | Needs Update | — | only their setup step |
| `llm-provider-service`, `llm-provider` (GraphQL) | `llm-providers` | Needs Update | REQ-001 | built-in key saves and Qwen setup removed; a custom provider's new key added |
| `claude-sdk-client`, `-session-opening`, `-spawn-environment` | `claude-runtime` | Needs Update | REQ-015 | two forms: sign-in and relay |
| live Claude tests with `CLAUDE_AGENT_SDK_AUTH_MODE` | own groups | Needs Update | REQ-015 | `AUTOBYTEUS_CLAUDE_AUTH` |
| `grok-build-launch-profile`, `relayed-launch-shapes` | `grok-runtime`, `node-access` | Needs Update | REQ-015 | the route decides |
| `mid-run-workspace-skills.test.ts` | `skills` | Needs Update | REQ-015 | Codex thread provider added |
| `github-access-rule.test.ts` | `extensions` | Needs Update | REQ-001,019 | vault location in guidance |
| component and utility `ApplicationLaunchReadinessNotice` specs | `app-pages` | Needs Update | REQ-001,020 | vault section name and destination |
| `output-limit-recovery-flow`, `llm-phase-summary-output-limit` | `ts-agent` | Needs Update | REQ-003 | use the provider handle |
| `workspace-path-utils`, server `test-shared-vault` | `ts-tools`, `node-access` | Add | AC-013 | case variants of both C8 paths, before and after creation, plus an allowed sibling |
| `vertex-ai-search-strategy` | `ts-tools` | Needs Update | REQ-001,012 | short serving config must point to the current field, not a retired setting |
| `provider-relay.integration` | `node-access` | Needs Update | REQ-003,017 | same RunKeys for launch and call, current node key vs held key |
| `server-runtime-app-data-migration-gate`, `studio-preclose-order` | `migrations`, `server-lifecycle` | Needs Update | AC-013,009 | full C8 path set, HTTPS cleanup order |
| `voice-input-routes.test.ts` title | `extensions` | Needs Update | NAS-79/80 preserved | the existing joint case must literally name each scenario for the architecture guard (baseline fix) |
| Agent definition avatar, runtime rollback notification and application reinstall | `agent-definitions`, `updates`, `app-catalog` | Still Valid | preserved | unaffected owner construction cases found by CRR-001 search |
| Other cases in added groups | above | Still Valid | preserved | no change to unrelated tool, file, prompt or app behavior |
| the remaining `clientPromise` tests | `ts-llm` | Needs Update | REQ-003 | one `provider-client.ts` |
| `ProviderAPIKeyManager`, `WebSearchConfigurationCard`, `providerApiKey/*`, `settings.spec` | `llm-providers`, `settings` | Replace | REQ-001, 020, 021 | the Key Vault page |
| test-vault tests, launcher tests for `--edit-test-vault` | `node-access`, `desktop-shell` | Stale / Remove (step 2) | REQ-013 | a test uses a vault address |
| index rules, changes one after another, write failure leaves both unchanged | `node-access` | Add | AC-001, 002, 004 | `OwnKeyrings` |
| migration: none, one, all entries, Gemini with two, the three settings, failure between steps | `migrations` | Add | AC-011 | C7 |
| `RunKeys`: model change, compaction, refusal, late refusal, failed lookup | `node-access` | Add | AC-003 | REQ-003 |
| refusal rule with the recorded answers of F-41 | `ts-llm` | Add | REQ-017 | C11 |
| Codex resume: same key, other key, key to sign-in, sign-in to key, new tools during the run | `codex-runtime` | Add | REQ-015 | DEC-039 |
| Continue after a key problem, per runtime | own groups | Add | REQ-017 | DS-007 |
| `key_problem` live and reopened, one agent, team and Org | `streaming`, `run-history`, `stream-contracts` | Add | REQ-017 | every hop |
| bytes on the wire, also with a wrong fingerprint; 5 s limit; 60 s, 30 s and 24 h rules | `ts-other`, `node-access` | Add (step 2) | AC-005 to 009 | C4, C6 |
| gate cases for `vault_client`; no connection left open at close | `node-access`, `server-lifecycle` | Add (step 2) | AC-009 | NA-3 |
| a marker value in no log, event, answer, file or process environment | `node-access` | Add | REQ-008 | security |
| test setting on the real app data folder; the two denied paths | `node-access` | Add (step 2) | REQ-013 | C8 |

### IR-002 rerun plan (before edits)

CRR-001 on `3419d9633f`: rerun the three failing server files, file-tool boundary, affected TS tools and unrun in-process cases naming changed owners. Reuse unchanged unit and integration results (including reviewer passes). No live, probe, API or E2E run here. IMP-01–09 still valid for their exercised code. IMP-10/11 denial checks need rerun; remaining cases still valid. Recheck IMP-12/13/14 cheap gates; packaging limitation unchanged. CR-003 adds the missed groups and corrects catalog triggers.

### Impact updates

- E2E authoring/execution stays with API/E2E after review; no baseline adjustments. Their pre-review guidance: include real-e2e-provider-capabilities.e2e.test.ts:223 (old Claude environment selection), live-e2e-harness.ts:1191 (must use providerRelay; passing no args would choose sign-in) and :1300 (getSearchConfig preflight), plus the files and exact diagnostics in IMP-02. Replace Qwen .env repair with C13 POST/PATCH failures and persistence of the previous pair across restart. The credential-proxy GitHub fixture needs createVaultOwners, service and entries.close(). Replace editable test E2E at step 2.
- Step 2 covers the registered node TLS listener, admission decisions, transport, selection cache and synthetic sharing persistence in node-access and ts-other, plus client launcher and setup groups. No real test vault is read, converted or provisioned (SR-031).

- C8 expanded the search to `git grep -nE 'testVault:|TEST_VAULT_EDIT_LAUNCH|edit-test-vault|open-test-vault|synthetic-test-vault|isolatedLaunchContract'` across tests, launch scripts and setup. **Needs Update**: `computers` unit and run-binding-deletion integration fixtures (protected test credentials directory), `desktop-shell` marker integration and environment tests (contract 1), `ts-other` resolver and shared live helpers (address). **Replace**: server E2E fixture consumers in IMP-12/13; test-vault-editing E2E now tests read-only addresses instead (API/E2E to author). **Add**: `ts-tools` workspace-path-utils missing-path symlink case, C8 denial and local provider stand-in; `node-access` page exclusivity, rename/disconnect, Qwen refusal and same-tick invalidation. Retain all other cases in the picked groups not expressly replaced or retired, including single-secret and existing relay behavior. Removed AC-010/012 not targeted; transport targets AC-005–009.
- Selected implementation checks: IMP-01–14 for IR-001, IMP-15–20 for IR-002, IMP-21–24 for IR-003, IMP-25–28 for IR-004, IMP-29–33 for IR-005, IMP-34–38 for IR-006, and IMP-39–43 for IR-007. Coverage recommendations (Continue, live/reopen, leakage across processes, release) remain independent work where not exercised in the listed checks.

## Implementation checkpoints

- **Keys: `deafd36340`** is the step 1 code snapshot that can still read the old folder. Real provisioning was a separate Solution Designer operation (DEC-042; see solution revision record), not performed by implementation. Live checks were not run by implementation; see the API/E2E report for executed checks and Not Tested gaps. Earlier isolated migration-order test repair `2435819d10`. Catalog cleanup `f5015d4289`, then style leaf `7772becce3` to break the Token Usage reciprocal dependency. Remaining step-1 test-vault dependency goes with the reader removal (IMP-12).
- **IR-007**: `08ec816f3a` merged the requested base, `5a3af08238` closed the overlap checks in source, `b711fb347e` took documentation only, `1923badc36` preserved DR-001 and `091fc694a7` saved the test plan.
- **IR-006**: `31c37f4ffa` SR-036 targeted gateway lifecycle and regression cases.
- **IR-005**: `08450c177b` merges the requested personal into the ticket, `58b7928b5c` restores the holder type export and tests the intersection.
- **IR-004**: `5427587427` SR-035 and AR-014, IMP-24 → IMP-25. `c664113f97` keeps the input disposition at the host to remove a type edge (IMP-28). No API/E2E edits.
- **IR-003**: `cd0eeb16f5` CR-004, `398461e116` SR-034 checkpoint. IMP-24 unresolved at that checkpoint.
- **IR-002**: `80655e0a32` file-tool matching and search text; `5798316a1d` test fixtures and catalog; `306d6d04e7` baseline scenario name.
- **Sharing: `da871dfc91`**, address cutover `942a2393e1`, C2 persistence and C6 invalidation `28a8486a23`, affected tests and packaged marker source `4059af41a8`, `3419d9633f`.
- Designer SR-031, after ARCH-REV-003 (SR-029) and SR-030. Large / High, independent source review required. Release held here. SR-030/REQ-022 records a post-merge beta decision; ARCH-REV-008 handoff reiterates the hold. Solution Designer/Delivery must confirm the founder’s direction before any release. Include the node update and the changed Claude auto + inherited ANTHROPIC_API_KEY (now sign-in) under "What you need to do". No merge into the target branch or release during implementation.

## Checks Run

macOS, Node 22.23.1, 2026-12-20 (IR-005–007 checks 2026-12-21), isolated HOME and synthetic inputs. Initial working-tree checks are grouped at their resulting checkpoint, with their affected reruns identified in the excerpts.

| Check | Revision | Scope and result | Evidence |
| --- | --- | --- | --- |
| IMP-01 | deafd36340 | Changed server units and migrations. Concurrent initial shards hit SQLite setup locks. Serial runs: focus2 219 passed; focus3 158 files passed / 4 skipped, two failures fixed and both rerun (focus4 59 passed). After fixture changes focus5 18 passed files and one failed, then focus6 all 5 DeepSeek cases passed. | evidence/IMP-01-unit.log |
| IMP-02 | deafd36340 | Server typecheck **failed**: production 0, tests 859/279 vs baseline 848/275, all 11 additions in E2E/harness; API/E2E confirmed it needs reviewed handoff before editing tests. | evidence/IMP-02-typecheck.log |
| IMP-03 | deafd36340 | Nuxt settings, catalog, guards and typecheck. Initial failures and reruns in excerpt; last provider/vault 25 passed. Web typecheck PASS, production 0, tests unchanged baseline 85/35. Icons bundle rebuilt after discovering missing menu icon; guard:web-boundary, guard:localization-boundary, audit:localization-literals, icons:check all 0. | evidence/IMP-03-web.log |
| IMP-04 | deafd36340 | Isolated local built server + Nuxt dev, headless Chrome via playwright-core. 1512×859 and 390 wide, also 920 and Chinese. Opened Settings sections, added/saved/renamed/switched artificial keys and inspected selected runtime label, followed Open Key Vault and Back. Checked 11 adjacent pages wide/narrow for overflow. Missing narrow menu icon corrected by regeneration; checked again. | evidence/IMP-04-{two,choice,menu,linked,zh,gemini}.png (selected keys, runtime label, narrow navigation, provider link, locale, Gemini) |
| IMP-05 | f5015d4289 | Catalog now OK after retiring empty folder. Licensing, hygiene, contract dist, tracked imports and generated GraphQL checks 0; cycles failed on test vault and Token Usage reciprocal imports, see checkpoints above. | evidence/IMP-05-guards.log |
| IMP-06 | da871dfc91 | TS and server builds, runtime deps and sanitized smoke pass. TS secrets 7 files/42 tests (some tests since retired by C8); node gate, certificate, raw wire, wrong certificate, shutdown, timeout and SQLite. First TLS case hit test teardown timeout (42 passed, 1 failed); fixed relay socket cleanup and reran both affected files: 17 passed. AC-003,005–009. | evidence/IMP-06-sharing.log |
| IMP-07 | da871dfc91 | Sharing Nuxt spec 12 passed. Icons current. Web typecheck PASS 0 production / 85 test errors at baseline, before desktop cutover. AC-001,005–007,020. | evidence/IMP-07-web.log |
| IMP-08 | da871dfc91 | Two isolated built servers and Nuxt previews on loopback, Chrome 1512×859 and 390×844, see rendered check. Connect with incomplete access key, correct it, confirm read-only label, turn off, revoke, disconnect. AC-005,007,020. **Pass** for preview only. | evidence/IMP-08-{badkey,sharedmobile,off}.png: incomplete input, Default in use with no edit affordance, refused change when sharing is off |
| IMP-09 | 942a2393e1 | Node launcher tests 55 passed; Electron server environment 19 passed. C8/AC-013, no editable mode. | evidence/IMP-09-launch.log |
| IMP-10 | 942a2393e1 before final path fix | C8 TS/server builds and smoke **pass** at this checkpoint, TS tests 35 passed. Server focused 39/40 files, 383/384 cases; file-tool denial under a symlinked parent **failed**, fixed and rerun IMP-11. | evidence/IMP-10-address.log |
| IMP-11 | 942a2393e1 → 28a8486a23 → 4059af41a8 | TS alias guard 9 passed; recompiled the file-tool dependency alone. Affected server rerun 23 passed including denial of both paths, timeout, C8 pinned fake server and local HTTP provider (wrong 401, selected 204). After adding Qwen refusal, sharing exclusivity, C2 rename + disconnect and C8 fixed selection: 22 passed. TLS + computer-manager integration after fixture type fixes: 11 passed. AC-001–009,013. | evidence/IMP-11-owners.log |
| IMP-12 | 28a8486a23 | Catalog 3658 files OK, licensing, localization, web boundary and icons pass. Module check initially refused dirty tree; committed retry no new reciprocal pairs (dispositions below). Hygiene **fails** on 6 stale E2E imports; no production hit. | evidence/IMP-12-guards.log |
| IMP-13 | 28a8486a23 → 4059af41a8 | **Server type gate FAIL** on final TS source (ran gate directly against already-built dependencies without prebuild). Initial 870 incl. two non-E2E fixture errors corrected in IMP-11. Final: 0 production errors; 868/288 vs 848/275 baseline, +20 all E2E/harness. This supersedes, does not add to, IMP-02. Exact diagnostics included. | evidence/IMP-13-typecheck.log |
| IMP-14 | 4059af41a8 → 3419d9633f | Web gate directly against prepared types: stale marker test import failed first. Corrected marker JSON and desktop fixture; **gate rerun PASS, 0 production / 85 test errors at baseline**. Marker integration **failed** only for existing unpacked 1.5.19-beta.2 (16 Dec) advertising contract 2. Three source/resource/lifecycle assertions passed. No editing old build artifacts or weakening the check. | evidence/IMP-14-desktop.log |
| IMP-15 | f362e96c8e → 80655e0a32 | CR-001/004. New C8 and Vertex assertions first: 3 failed as expected (both path cases, 1 serving config). After fix, TS file/search and ts-agent 140 passed, file/search in-process integrations 89 passed. Native comparison and missing suffix folding exercised on macOS, not Windows. | evidence/IMP-15-tools.log |
| IMP-16 | 5798316a1d | CR-002. Run-held relay (all 5), startup gate (21), pre-close (1), C8 (4), GitHub (3) passed, 34 total. These fixtures need only shared types; first compiled changed TS paths. Full server + shared builds, sanitized smoke and integration prerequisites subsequently passed. | evidence/IMP-16-recheck.log |
| IMP-17 | 5798316a1d → 306d6d04e7 | CR-002. After preparation, 22 server integration files (91 passed cases, 39 skipped); 27 additional unit/architecture files (361 passed, one failed). The name guard expects each NAS ID literally; the existing owner/phone GET + POST case on base used “NAS-79/80”, so NAS-80 was invisible. Corrected only the title in separate TESTING rule 9 baseline fix, reran that guard: 1 passed. | evidence/IMP-17-server.log |
| IMP-18 | 5798316a1d (TS), 306d6d04e7 | Further affected paths beyond owner hits: provider clients/refusal 239 passed, 6 skipped; server launch, composition and adjacent owners 192 passed, 1 skipped; host, run and catalog integrations 55 passed, 21 skipped; native→web Codex projection 2 passed. | evidence/IMP-18-coverage.log |
| IMP-19 | 306d6d04e7 | CR-003. Updated two cross-feature triggers and compared 47 picked groups against test changes. All 126 present changed test paths map to a picked group. IR-001 removed the obsolete provider form spec/folder; its prior group is llm-providers. | evidence/IMP-19-catalog.log |
| IMP-20 | 306d6d04e7 | Rechecked prepared workspace. Web type gate PASS (0 production, tests 85/35 baseline). Server type gate **FAIL** (0 production; 868/288 vs 848/275), exactly the same 20 E2E/harness lines as IMP-13. Catalog (3658) and licensing pass; hygiene **fails** on exactly the same six E2E imports. Ticket cycles: 0 new pairs, identical seven group notes. | evidence/IMP-20-gates.log |
| IMP-21 | 2171debf16 → 398461e116 | Native diagnostic → failed turn before fix: 3 failed incl. own/shared raw 401. Interim test edit error corrected. Added app observer coverage found 2 missing messages at native completion; fixed. Final 47 passed in 4 units. Includes owner redaction, single/member projections, history normalization + both conversation reads, observer through binding and event sinks, thrown relay refusal during binding creation. Stand-ins for stores/runs. | [owner](evidence/IMP-21-owner.log) |
| IMP-22 | cd0eeb16f5, 398461e116 | 214 passed in 16 adjacent server units, 21 TS incl. CR-004 and all six application texts; narrow TS compile; contract builds and 32 + 40 + 12 passed. Nuxt parser, team frames, row times and Codex native-to-live integration 45 passed. | [regression](evidence/IMP-22-regression.log) |
| IMP-23 | 398461e116 | Catalog OK 3658; diff check clean. Changed-file TS diagnostics only: 0 in 16 server source files and two tests, **5** in launch-service test (same 5 with the original file). Not a type gate pass. No baseline edit. | [checks](evidence/IMP-23-checks.log) |
| IMP-24 | 398461e116 | **Fail – Design Impact**. Throwaway in-process probes inject a typed Codex start refusal for a missing shared key. First member input and terminated binding reopen failed 4 privacy assertions (historical red; see IR-004 map and IMP-25). Removed temporary test copies. | [reproduction](evidence/IMP-24-start-gap.log) |
| IMP-25 | 5318b8f813 → 5427587427 → c664113f97 | IMP-24 reproduced (two failing cases, four assertions). Both passed after SR-035. Check the owner card, internal REJECTED metadata **and** the actual host's answer, RUN_FAILED, lastErrorMessage and reopen error code/text. Removed throwaway fixtures. | [probe and script](evidence/IMP-25-refusals.log) |
| IMP-26 | 5427587427, c664113f97 | 17 TS tests and strict module compile; 182 + 117 + 96 = 395 server unit/architecture tests in 23 files. Both keys, agent/member, first and later inputs, rejected and thrown, Continue, reopen, switch, readiness, stop, orphan and quarantine. Ordinary errors unchanged. After moving the input helper, reran the affected host, consumers and boundary guard, 145 passed in 10 of those files. | [focused cases](evidence/IMP-26-privacy.log) |
| IMP-27 | 5427587427, c664113f97 | Integration preparation including server build, then 22 passed across five in-process files: Team reopen, application visibility, model configuration and binding/computer deletion. Prepared again and reran the three host consumers after relocation (15 passed). | [build and integration](evidence/IMP-27-integration.log) |
| IMP-28 | 5427587427, c664113f97 | First scoped TS check had two source diagnostics; corrected. Production 0 both projects, tests at unchanged baseline (server 848/275, web 85/35). Both full type gates pass. Three contract dist packages current. Catalog 3658, licensing, artifact hygiene and diff checks pass. No new reciprocal pairs, seven ticket groups below. | [gates](evidence/IMP-28-gates.log) |
| IMP-29 | 08450c177b → 58b7928b5c | Verified both parents, 882 ancestry and 17 overlaps. Initial server build: TS2724 PassHolder export removed. After restoring the consumed export, server and SDK preparation **passed**. 358 whitespace flags only in 882's incoming archived evidence; not reformatted. Ticket server source/unit diff clean. | [merge and build](evidence/IMP-29-merge.log) |
| IMP-30 | 58b7928b5c | Focused server units: 67 + 173 + 113 + 165 = **518 passed** in 46 files. Scripted ACP handshakes, Grok tool-list readiness and reopen, session selection, DeepSeek launch, credential and adjacent runtime callers. New ACP teardown corrected after type check and that case alone reran green; 21 filtered cases passed in original batch. | [unit cases](evidence/IMP-30-launch.log) |
| IMP-31 | 58b7928b5c | **69 passed** in seven in-process proxy and vault integration files, including host and provider/peer relay. **11 passed** in four Nuxt specs including token usage states. | [proxy and Nuxt](evidence/IMP-31-proxy-web.log) |
| IMP-32 | 58b7928b5c | **Server typecheck FAIL**: production 0, tests 846/275 vs 845/274. Sole final excess: `tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts(245,9): error TS2367: This comparison appears to be unintentional because the types '"application"' and '"test"' have no overlap.` API/E2E owns that test. Web **PASS**, production 0 and 85/35 baseline. No baseline edit. | [diagnostics](evidence/IMP-32-type.log) |
| IMP-33 | 58b7928b5c | GraphQL generated file current, three contract packages current, catalog 3665, licensing and hygiene pass. Integrated module cycles pass with no new reciprocal pair; seven group notes below. | [cheap gates](evidence/IMP-33-gates.log) |
| IMP-34 | d6089a39b2 + new cases before source edits | **Reproduced:** two failures on the old primary value with the right sibling, directly via the gateway executor after Others and MCP-page saves. One TS failure: a first call still ran after close during connection. The three cases pass on 31c37f4ffa (IMP-35/36). | [pre-fix reproduction](evidence/IMP-34-mcp-red.log) |
| IMP-35 | 31c37f4ffa | TS MCP and shutdown units **105 passed**; managed STDIO, HTTP, reference and registrar integrations **32 passed** (Node and Python fixtures). Same-server replacement during close, sibling and native preservation, failed close and late connection. | [TS lifecycle](evidence/IMP-35-mcp-ts.log) |
| IMP-36 | 31c37f4ffa | Server/SDK integration preparation passed. Server MCP group, resolver, agent resource and architecture checks **209 passed** (21 files); in-process integrations **43 passed**, 4 gated SQLite / Google Slides cases skipped. Includes both saves with a real throwaway STDIO process, held and new native scopes, failed write and interruption after plain-field edit. | [server and gateway](evidence/IMP-36-mcp-server.log) |
| IMP-37 | 31c37f4ffa | **Server typecheck FAIL**: production 0, tests 846/275 vs 845/274. Only excess: `tests/e2e/runtime/mcp-and-tool-lists/mcp-run-session-cleanup.e2e.test.ts(30,10): error TS2459: Module '"../../../../src/mcp-gateway/mcp-gateway-tool-executor.js"' declares 'MCP_GATEWAY_EXECUTION_SCOPE_ID' locally, but it is not exported.` E2E import change below, no baseline edit. Web **PASS**, production 0, baseline 85/35. | [type gates](evidence/IMP-37-mcp-type.log) |
| IMP-38 | 31c37f4ffa | Catalog 3665, licensing, artifact hygiene and integrated module cycles passed. Seven group notes below. No GraphQL operations or contract inputs changed; reuse IMP-33. | [repository gates](evidence/IMP-38-mcp-gates.log) |
| IMP-39 | 025f67cc5c → 08ec816f3a → 5a3af08238 → 091fc694a7 | Both merges and ordered parents verified. All 25 emitted files match source. Relative to the validated code, **19 identical JS** including the three shared relay paths, five files lose export modifiers only, one loses the unused Org class and import. All 34 removed/narrowed names and VaultKeyRoute absent from public declarations. Run grant still exported with nullable keyId, one local three-state status. | [merge and emit comparison](evidence/IMP-39-merge-emit.log) |
| IMP-40 | 5a3af08238, 091fc694a7 | Server and integration prerequisites built. **96 passed** in six focused unit files, **35 passed** in three host/provider/peer integrations, **174 passed** in 14 caller files. Synthetic data, no live providers. | [launch and forwarding](evidence/IMP-40-relay.log) |
| IMP-41 | 091fc694a7 | All nine incoming architecture scans **56 passed**. Includes both database-open assertions, node access, tracked imports and provider composition. | [architecture](evidence/IMP-41-architecture.log) |
| IMP-42 | 091fc694a7 | Both full type gates passed. Production 0 in each. Test diagnostics at baseline: server 840 in 272 files, web 85 in 35. No local baseline adjustment. | [type gates](evidence/IMP-42-types.log) |
| IMP-43 | 091fc694a7 | Generated GraphQL and three contract packages current. Catalog 3665, licensing and hygiene passed. Strict cycles at target/base 6aebb86d93: **no new reciprocal folder pair**, seven existing groups below. | [integrated gates](evidence/IMP-43-integrated-gates.log) |

### IR-007 integrated rerun and reuse (DR-001)

- **Inputs.** Reviewed/validated `270bf036a7` → `025f67cc5c` (two architecture records only). From merge base `02ef7b30b0`, `git diff --name-only` excluding ticket records: 580 own paths, 37 incoming from `150b52b217`, four in both as mapped above. `08ec816f3a` parents verified, path sets match both ways. Incoming 145 narrows exports, 144 updates architecture scans, 146 changes a gated project timing harness. Follow-up `5a3af08238` and 147 documentation merge `b711fb347e` with `6aebb86d93` (580 own, one incoming `docs/modules/embeddings.md` under server, none in both). Combined checks at `091fc694a7`.
- **1. Integrated gates**: IMP-42/43. No baseline edits here: incoming 144 removed five existing test diagnostics in two architecture tests. The only new helper is private to the nine scans. No overlapping setup, list, migration, Prisma, build config, dependency or lockfile change. No full-suite or fresh-package rerun under this role.
- **2. Shared paths**: IMP-39/40. Verify all 25 modules and emitted declarations against the two parents. The three overlapping modules match the pre-merge JavaScript, even including comments. Run relays, launch shapes, proxy core, native construction, status service and resolver. Database guard included once under group 4.
- **3. Ticket cases reaching incoming code**: IMP-40. Rerun IMP-30's affected relay and launch consumers (also ACP, DeepSeek, Grok, configured MCP, provider construction and app launch), availability, app readiness and targeted Org cases. From IMP-31 rerun host, provider relay and peer with the newly built server. Reuse unchanged integration-catalog, Git, connection, layout, token analytics, turn replay and skills checks. Reuse IMP-35/36 for saved MCP server lifecycle: 145's adapter does not change gateway caching. No stale failure is credited as a pass.
- **4. Incoming cases reaching the ticket**: IMP-41, all nine changed architecture files. The NAS-80 guard passes with IR-002's explicit title. The project index load harness change (146) concerns test setup and timing only; no shared exercised change. No migration or product list intersection. Other unchanged API, device, storage, rendered UI and migration results stand on their recorded revisions, subject to API/E2E review.

### IR-006 prior evidence

IR-006 no base merge; rechecked the TS and server owners, their lifecycle callers and project gates. No broader unrelated suites, operator data, real CLI, E2E/API, packaging, deployment or release work. SR-036 requires the API-03f reproduction and TESTING requires the E2E import update; role ownership reserves E2E edits/execution for API/E2E after review. IMP-34/36 are in-process evidence only. API-03f remained failed at that point. API-REV-004 later recorded the passing rerun.

### IR-005 post-merge rerun plan and results

Pre-merge: implementation `c664113f97` (IMP-25–28, CRR-004), API/E2E source through `08865b1917` (API-REV-002, `492b7a0797`), ticket tip `bea9be9978`. Compared each tip with `b2d014b1be`, 17 overlapping paths. Merge `08450c177b`, checked source `58b7928b5c` on top of `02ef7b30b0`. No blanket rerun.

1. Whole-tree cheap gates: IMP-32–33. Server production compiles. **Server test gate still red on one incoming E2E**; exact diagnostic below. No baseline edit.
2. Hand resolutions: the four decisions above → launch profiles, ACP, DeepSeek and proxy unit cases plus local proxy integrations (IMP-30/31). Full server build after restoring the type export (IMP-29).
3. Ticket cases touched by incoming code/fixtures: reran launch/relay callers, credential proxy and registry, tool-list reopen, skill and configuration fixtures, Studio shutdown ordering, runtime availability, observer and launch, and the token usage and runtime presentation specs (IMP-30/31). API/E2E owns live Grok AC-015, affected SDKs and the changed GitHub shell and available-runtime E2E callers.
4. Incoming cases touching ticket code: Grok launch, capability, compaction, usage limits, prompt, turn/session replay, ACP self-starts, tool reads and reopen, shared DeepSeek harness and token analytics (IMP-30/31). API/E2E owns the real-version suite, runtime replay, node-access and MCP endpoint coverage. Reuse unchanged IR-001–004 evidence for vault persistence, Settings, transport and C11, and API-REV-002's resolved API-F01. No untested scenario or historical failure is counted as a pass.

IR-004 used an empty inherited environment with a throwaway HOME, synthetic fixtures and one worker. Checked-in type scripts during high load, then full pnpm commands on final source. After the input helper moved, repeated the host checks and gates it reached. Reuse unchanged IR-003 owner, parser, projection and conversation cases (IMP-21–22) and IR-001/002 unaffected checks, not the superseded failed results. No merge in IR-004. Not run in IR-004: whole group unions, API or E2E (including API-04h), live providers, release or desktop packaging. No access to operator keys or the founder's vault. No baseline edit.

IR-003 used single-worker narrow checks under load (1-minute load >20; 39–54 near handoff). Reused unchanged Settings, C7, storage and transport checks. That round deferred preparation, contract-dist, cycle, hygiene and project type gates to IR-004 (IMP-27/28). No API/E2E run by implementation: API-04h is API/E2E’s existing red reproduction. No real vault, credentials, running user instance, deployment or merge touched.

Commands, exercised test paths and temporary full-output locations are in the evidence excerpts. Screenshots are from macOS Chrome on 2026-12-20. Test counts overlap on purpose; do not sum them. IR-002 type gates used the checked-in gate scripts sequentially with lower priority, no build, after shared preparation. During sustained high machine load, restricted rebuilds and reruns to affected checks (TESTING, machine load). No packaged rebuild. No base merged during IR-001–004. IR-005 merge plan above.

### IR-002 selection and reuse

- Compared `git diff --name-only 3419d9633f 306d6d04e7`: production changes only in TS file-tool path matching and Vertex validation text. All other changes are the catalog and focused fixtures (plus review records). No baseline merge. No changed server entry point, UI, launcher or schema since IR-001. Reused the unaffected results per TESTING “Rerun by impact”: IMP-01 (including workspace skills and GitHub rules), IMP-03 (both app readiness specs), IMP-04/06–09, and unchanged cases of IMP-10/11. Rechecked path enforcement and affected units/integrations plus type and repository gates. Prior failed or skipped cases are not credited.
- Catalog union (IMP-19) is a candidate list, **not** a claim of running 2,956 entries. Applied TESTING steps 2–4: selected changed tests, direct owner hits and callers exercising changed launch/turn, secret, Settings or storage paths. Examples: real loopback provider relay + fake provider, actual startup/pre-close hooks, vault SQLite consumers, registered file tools, search drivers, run and host lifecycle, Claude and Codex session paths. Excluded tests exercising unrelated behavior in the same groups. API/E2E owns broader journeys and live/system gates.
- CRR-001 121-unit selection: reused 118 files from its successful results at `3419d9633f`, reran the two failing files and C8. Its “24 integrations” included one GitHub unit file (IMP-16) and two gated live Codex probes (not run). Of the 21 integration files, one prior unchanged computer fixture (IMP-11), relay rerun (IMP-16), 19 files selected in IMP-17, including live-gated skips. Beyond this set IMP-17/18 exercised additional cases from the catalog. See IMP-19 for mapping. No live gates enabled, no credentials handled. Retain the C-07 application-stream note in CRR-001 for the Solution Designer; it was not an implementation finding.

### Module cycle dispositions (IMP-12, IMP-20, IMP-28, IMP-33, IMP-38, IMP-43)

IR-007: integrated strict mode, target `origin/personal` and base `6aebb86d93`, HEAD `091fc694a7`. No new reciprocal folder pair. Same seven group notes as IR-006 (server files 416, TS files 2, server depths 78/243/277, web depths 95/109). Keep the existing dispositions below: the conflict resolution adds no runtime imports or module edges, and the incoming Org cleanup is on both sides of this comparison.

IR-006: integrated strict mode, target `origin/personal` and base `02ef7b30b0`, HEAD `31c37f4ffa`. No new reciprocal pair. One additional server edge at each folder depth inside existing groups: configuration imports the shared gateway scope from an import-free leaf, not the executor. Keep this edge to ensure the save targets exactly the scope used for calls. Same seven groups and otherwise unchanged dispositions as IR-005.

IR-005: integrated strict mode, target `origin/personal` and base `02ef7b30b0`, HEAD `58b7928b5c`. No new reciprocal pairs. Retain the same seven dispositions below: shared relay helpers in the server file group (409 → 416), TS resolver naming (2), server depths 1/2/3 (78/243/277 members after the base refresh) for the vault boundary, web depths 2/3 (95/109) for Settings. The conflicting edits do not add another dependency group.

IR-004: at `5427587427` the host imported a helper that imported the application execution contracts for a type. That grew the server file group by one (416 → 417). At `c664113f97` the host, already reading that contract, handles the disposition and imports only the error projection from a leaf. Compared with IR-002 there is no new file group member. The ticket dispositions below stand.

Ticket mode, target `origin/personal` at `4452aedf72`, merge base `b2d014b1be`, source `28a8486a23`. Rechecked in IR-002 at `306d6d04e7` with the same target and base; the seven group notes were identical. Seven group notes, no new reciprocal folder pairs:

- Server files (409→416): runtime launchers now depend on the shared relay decision and Codex session helpers. Keep those edges: no second runtime-kind policy, pass preparation is per run, not at import time. Launch and shutdown exercised in IMP-01/06.
- TS files (2 remaining): lazy test resolver → provider-secret-id; the opposite edge is type-only for ProviderApiKeySlot. Keep shared naming instead of duplicating the mapping. IMP-10 includes vault graph.
- Server folder depths 1, 2 and 3: keep the key-vault/REST orchestration edges to existing secret owners, settings and credential proxy through composition (design X-8); status/event paths read RunKeys, not the underlying entries. No reciprocal owner for provider writes.
- Web depths 2 and 3: unchanged groups. Keep shared settings localization, rendering formats and typed REST client dependencies. Token Usage styles moved to a leaf instead of introducing a pair. Re-evaluate the groups during integrated delivery.

## Frontend Rendered-Result Check

- IR-007: Not Applicable. No rendered code or runtime behavior change; reuse earlier rendered results.

- IR-006: Not Applicable. Server-side lifecycle only; no changes to Settings or rendered interaction.

- IR-005: no new rendered design or manual frontend resolution. The automatic TokenUsageAnalyticsView merge keeps personal's NO_USAGE check and the ticket's style separation. IMP-31 Nuxt cases exercise the combined view. No new manual render claimed.

- IR-004: Not Applicable. Internal TS and server error handling only. No UI, interaction or owner copy change.

- IR-003: no component, layout or interaction change; web changes are wire acceptance/projection only. IMP-22 checks live/replay folding. No additional render claimed; real failed-card inspection remains open.

- Product Design revision 20 and C13. Reviewed current Settings pages, field controls, typography, spacing, focus states, confirmation dialogs, localization and icon bundle. Inspected the actual dev UI using built `dist/app.js --host 127.0.0.1 --port <free> --data-dir <tmp>` per instance plus `nuxt dev --host 127.0.0.1 --port <free> --dotenv /dev/null --no-fork` and disposable node access. Fresh Chrome contexts, no desktop user instance. Preview processes stopped, temp server data removed.
- IMP-04: Settings slim bar/menu and Back, keys list, add/rename/select, Gemini, model list and runtime deep-link/label. Checked hierarchy, adjacent settings alignment and overflow wide/narrow, including Chinese. Regenerated the missing mobile menu icon and verified opening the menu again.
- IMP-08: in two windows on different nodes, enabled sharing, created one-time access key, left the tab, checked incomplete retry and a successful connection over loopback HTTPS. Checked the second node could see the selected OpenAI label but not edit; first showed last use. Confirmed turning off, failed change retaining the saved credential, revoked access, disconnect confirmation and return to own switches. No marker or bearer pattern found in the four preview logs. Only non-secret views retained.
- Limits: not a full 360×640 sweep or accessibility audit; not every refusal, offline/locked state, locale, populated Others, real failed turn, native device or packaged window was rendered. No assertion about real provider acceptance from a model list.

## Downstream Coverage Hints And Executable Validation Still Required

- **After source review:** API/E2E should assess the synthetic relay intersection only. IMP-39 shows identical emitted runtime for the shared modules; IMP-40 repeats local vs paired access, unavailable/missing status, launch shapes, availability callers and real loopback forwarding with disposable values. No API/helper change in this integration. Reuse API-04p (paired Antigravity 403 then synthetic success), API-08j (four missing-key reasons), API-09b within API-09abc2 (Claude discovery and run grants) and existing runtime availability evidence where unchanged. These are not new API/E2E runs or live turns by implementation. **No additional provider calls.**
- Historical IMP-37 and API-03f are resolved: import fixed in `988b5fd221`, independent MCP next-use pass in API-REV-004; see API-REV-006 for retained results and limitations. CRR-010 already reviewed the test fixes. DEC-043 (Claude), DEC-044 (Antigravity), DEC-045 (GitHub) remain beta-only Not Tested exceptions; no stable or physical two-machine claim.
- Return through the reviewed route, not directly to finalization. Delivery owns current-base verification, long-lived docs sync (including isolated-app instructions; preserve corrected root AGENTS.md and TESTING.md), packaging, release checks, and any requested beta per REQ-022 and founder instructions. No target-branch change, publication or deployment in IR-007.
