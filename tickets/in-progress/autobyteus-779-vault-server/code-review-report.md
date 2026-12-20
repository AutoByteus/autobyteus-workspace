# Code Review Report: Key Vault (autobyteus-779, part 2)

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
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001) and evidence IMP-01 to IMP-14
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation handoff IR-001 (Large / High), source `b2d014b1be..3419d9633f`, handoff and evidence `7b0dd0a604`. Both steps: Keys `deafd36340`; Sharing `da871dfc91`, cutover `942a2393e1`, `28a8486a23`, fixtures `4059af41a8`, `3419d9633f`
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; confirmed by the diff (about 280 non-test source files over server, `autobyteus-ts`, web, launcher; network admission, a new client kind, a migration, four runtime launches)

## Review Scope

- Changed implementation and behavior reviewed: the focus areas the handoff asked for (admission, pin-before-write, C2/C6 concurrency, C7 interruption, C8 protection, run and relay lifecycle, Settings) and every design spine with a code path.
- Files / areas reviewed (code read at `3419d9633f`):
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
| UC-013 | Confirmed with CR-001 | address only, access key from a 0600 owner file, no symlink (`test-shared-vault.ts:14-39`); real app data folder ignores it (`secret-vault-source.ts:64`); 409 `VAULT_SET_BY_TEST_ADDRESS` (`key-vault.ts:69-73`); file-tool denial: see CR-001 | – |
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
| C-01 | The file-tool denial compares paths case-sensitively; macOS and Windows file systems do not | S-01 | an agent asks `read_file` for `~/.autobyteus-test/VAULT-ACCESS-KEY` or `<data>/NODE-CERTIFICATE/node.pem` | `resolvePhysicalCandidate` keeps the caller's case (`fs.realpathSync` JS does not canonicalize case: checked, `/tmp/x/LOWER-FILE` → `/private/tmp/x/LOWER-FILE`); `isWithin` misses; the file is read | `workspace-path-utils.ts:17-29,58-60`; `fs.realpathSync.native` returns the on-disk case | Promote | This ticket | C8 names these paths and this ticket changed this normalization (IMP-10/11). CR-001 |
| C-02 | Unchanged tests of picked groups fail against the reviewed commit | S-02 | run of the test file | `provider-relay.integration.test.ts`: 5 failed (host now takes `runKeys` from the vault runtime while the test passes only `management`; text "Settings → API Keys"); `server-runtime-app-data-migration-gate.test.ts`: 2 failed (denied path list now has the two C8 paths); `studio-preclose-order.test.ts`: 1 failed (HTTPS port hook last) | commands under Checks Run | Promote | This ticket | CR-002 |
| C-03 | Tests changed in groups the Test Impact Plan did not pick | catalog rule (TESTING.md "Using the test catalog") | diff vs plan | `skills`, `extensions`, `app-pages`, `ts-agent` changed; `ts-tools` named only under Impact updates | Test Plan rows below | Promote | This ticket | CR-003 |
| C-04 | `VertexAISearchStrategy` error text names `VERTEX_AI_SEARCH_SERVING_CONFIG`, a setting this ticket removed | C7 (setting removed), C1 `servingConfig` | owner saves a short serving config in Key Vault; a search runs | `search-provisioning-service.ts:25` → `vertex-ai-search-strategy.ts:18-21` tells the owner to fix a setting that no longer exists | code | Promote | This ticket | CR-004 |
| C-05 | `shared-vault-client.ts` and `test-shared-vault.ts` import `vault/secret-vault-types.js` and `vault/windows-exclusive-acl.js`; the Dependency Rules forbid `ts/secrets/vault/**` except ID types | design Dependency Rules | – | both are leaves (no `node:sqlite`, no store): `secret-vault-types` imports only `key-problem` types; the ACL helper only `node:os`/`child_process` | import read | Reject | – | the rule's reason ("a client needs no local vault") holds; the error type is the shared failure shape the server reads |
| C-06 | `secret-management/vault-owners.ts` imports `remote-access/services/computer-name.js` | design Dependency Rules | – | leaf service for the C4 caller name header; no reverse edge (checker: 0 new pairs) | checker output | Reject | – | needed by C4 `x-autobyteus-node-name`; not a back edge |
| C-07 | Application stream projects the turn failure `message`, which for a key problem now holds `keyProblemText` (node name, address, label) while the design's "Left as it is" row says "an application must not learn another node's address or a label" | design "Where `key_problem` Travels" | application run on a connected node; sharing node asleep | `application-agent-stream-event-projector.ts:43-46` | code; DS-007 also puts the English text of `key-problem.ts` in the message by design | Reject as a finding | – | the design itself sends this text as the message (DS-007); the row's reason reads as about the structured field. Noted for the Solution Designer under Residual Risks |
| C-08 | `relay-offer.ts` reads statuses one after another; on a connected node with nothing held during an outage each status waits up to 5 s | C6 | a connected node that is also a relay node, after a restart, while the sharing node sleeps | offer slow, not wrong | code | Reject | – | no supported requirement on offer latency; C6 asks again "at once" by contract; combination not in the use cases |
| C-09 | `NodeCertificate` and `VaultSharingFile` refuse to start the node on an unreadable or unsafe file | design ("never replace a damaged identity") | damaged file | start fails with a fixed message | code | Reject | – | deliberate per design; no requirement to start without them |
| C-10 | `ProviderClient.usedKey` is per client; concurrent calls could note the wrong key | DS-007 | – | `RunKeys.noteRefusedByProvider` drops only the exact key it handed out (`run-keys.ts:51-58`) | code | Reject | – | identity check makes it harmless |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-001 (C8 denial bypassed by letter case on macOS/Windows). Otherwise traced: pin before write (`shared-vault-https.ts:47-56`, request on the checked socket through `createConnection` with no `agent`, H-1 avoided; one 5 s deadline; 401/403/404 mapped; 4 MB cap); gate (`node-access-gate.ts:61-73`: skip only for the two registered reads on our own TLS socket, forwarded `https` keeps admission and needs `x-forwarded-proto: https`, permission `vault_client` only there, `node-route-permissions.ts:136`); BL-2 (`node-https-port.ts`: first byte, 5 s wait and handshake limit, waiting sockets closed at `preClose`, TLS socket mapped to its raw socket for the private-network caller); C6 (`shared-vault-client.ts`); C2 (`KeyVault` serializes page commands and `view`, so a rename write cannot undo a disconnect or a choice); C7 (`label-saved-keys-migration.ts`); RunKeys and relay lifecycle (release with the pass at both run managers, standalone too); Codex resume three steps | CR-001 |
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
| No stale tests retained in changed scope | 11 | Fail | CR-002: unchanged unit/integration tests of picked groups fail on `3419d9633f`; E2E stale state is API/E2E's (below) | CR-002 |
| Test Plan And Placement: tests changed outside the picked groups | 11 | Fail | `skills`: `tests/unit/agent-execution/backends/skills/mid-run-workspace-skills.test.ts`; `extensions`: `tests/unit/integrations/github/github-access-rule.test.ts` (plan names `extensions` as unaffected); `app-pages`: `components/applications/setup/__tests__/ApplicationLaunchReadinessNotice.spec.ts`, `utils/application/__tests__/applicationLaunchReadinessNotice.spec.ts`; `ts-agent`: `tests/integration/agent/output-limit-recovery-flow.test.ts`, `tests/unit/agent/loop/llm-phase-summary-output-limit.test.ts` (the `clientPromise` search hit, labelled `ts-llm` in the plan); `ts-tools`: `tests/unit/tools/file/workspace-path-utils.test.ts` (named in Impact updates only) | CR-003 |
| Test Plan And Placement: added/moved/renamed tests in their group's folder | 11 | Pass | added tests sit in `node-access`, `migrations`, `ts-other`, `ts-llm`, `codex-runtime` and web `settings` folders; `pnpm check:test-catalog` OK (IMP-12: 3658 files, 65 groups) | – |
| Test Plan And Placement: catalog entries and check | 11 | Pass | no new group needed; check OK. Whether "a Settings section rename" should name `app-pages` in "Changes that reach other features" is part of CR-003 | – |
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
| Dead code removed in touched files | Pass | old test vault modules and forms removed; CR-004 is a stale text in an untouched file of the removed setting |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-ts/src/tools/search/vertex-ai-search-strategy.ts:19` text "VERTEX_AI_SEARCH_SERVING_CONFIG must include …" | DormantPath (text) | the setting is removed by C7; the value comes from the key's `servingConfig` | it tells the owner to change a setting that no longer exists | CR-004 |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the test vault folder, `pnpm test-vault`, `--edit-test-vault`, the removed settings and NA-3 change.
- Files or areas likely affected: root `AGENTS.md` (still says `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` and `pnpm test-vault status`; on this branch a folder value stops a test start with `TEST_VAULT_ADDRESS_INVALID`), `TESTING.md` "Test vault", `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3, NA-5, NA-7, NA-10, NA-11), `docs/modules/{secret_management,credential_proxy,agent_runtimes,codex_integration,antigravity_cli_runtime,llm_management}.md`, `docs/{settings,applications}.md`, `GLOSSARY.md`. Owners per the handoff: API/E2E (testing instructions) and Delivery (project docs).

## Additional Material Premise Validation (When Required)

None new or reclassified. The design review's premises (X-5 to X-7 Codex resume, H-1 socket trap, X-8 cycles) are confirmed in the code.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-001 (High) |
| 2 | Data Contract And Data-Model Tightness | 10 | – |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | – |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | – |
| 5 | Dependency Graph And Direction | 10 | – |
| 6 | API / Interface / Query / Command Clarity | 10 | – |
| 7 | Separation Of Concerns And File Placement | 10 | – |
| 8 | Naming Quality And Local Readability | 10 | – |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | – |
| 10 | Cleanup Completeness | 9.5 | CR-004 (Low) |
| 11 | Tests And API/E2E Readiness | 8 | CR-002 (Medium), CR-003 (Low) |

- Overall: 9.5 / 10 (average, one decimal). Below the pass bar in categories 1 and 11.

## Findings

### CR-001 — High, category 1: the C8 file-tool denial is bypassed by letter case on macOS and Windows

- Protects: data contract C8 ("the file tools of every node refuse `~/.autobyteus-test/vault-access-key` and the node's own `node-certificate/`"), AC-013; candidate C-01, scenario S-01.
- Problem: `resolvePhysicalCandidate` (`autobyteus-ts/src/tools/file/workspace-path-utils.ts:20-29`) uses `fs.realpathSync`, whose JavaScript form keeps the caller's letter case on a case-insensitive file system, and `isWithin` (`:17-18`) compares strings exactly. On macOS (APFS default) and Windows, `read_file` of `~/.autobyteus-test/VAULT-ACCESS-KEY` or `<app-data>/Node-Certificate/node.pem` opens the protected file. Checked on this Mac: `fs.realpathSync('/tmp/x/LOWER-FILE')` → `/private/tmp/x/LOWER-FILE` for an existing `lower-file`; `fs.realpathSync.native` returns `/private/tmp/x/lower-file`. The access key file reads every key of the sharing node; `node.pem` holds the node's private key. This ticket put both paths behind this check and changed its normalization (IMP-10/11), so the gap is this ticket's.
- Required action: make the comparison follow the file system: resolve the existing ancestor with `fs.realpathSync.native` (on-disk case) on both sides and compare case-insensitively on `darwin`/`win32` (as `secret-vault-source.ts:34-37` already does for the data folder). Add a case-variant test for both denied paths next to the alias test in `ts-tools`. Small and local.
- Classification: `Local Fix`, implementation.

### CR-002 — Medium, category 11: unchanged tests of picked groups fail on the reviewed commit

- Protects: TESTING.md "Choosing the path" step 3-4 and the skill rule that existing tests asserting replaced behavior are rewritten in this ticket; candidate C-02, scenario S-02.
- Problem (run on `3419d9633f` with `autobyteus-ts` rebuilt, isolated HOME):
  - `autobyteus-server-ts/tests/integration/credential-proxy/provider-relay.integration.test.ts` (`node-access`): 5 of its cases fail with `ProviderRelayKeyMissingError … Caused by: SECRET_VAULT_UNAVAILABLE`. The test passes a `management` double to `createCredentialProxyHost`, but the host now takes `runKeys` from the process vault runtime (`credential-proxy-host.ts:142`), so the run's key is never read from the double. Line 177 still expects "Save it in Settings → API Keys."
  - `autobyteus-server-ts/tests/unit/migrations/server-runtime-app-data-migration-gate.test.ts` (`migrations`): 2 cases fail; the expected denied-path list lacks `node-certificate` and the access key file (`server-runtime.ts:143-144`).
  - `autobyteus-server-ts/tests/unit/compositions/studio-preclose-order.test.ts` (`server-lifecycle`): 1 case fails; the pre-close order now ends with the HTTPS port's hook (`node-https-port.ts:59-62`), installed after the client connection close as `client-connection-close.ts` and the design intend. The test still expects the old three hooks.
  - The integration files of the picked groups were not run here (machine load 27, integration prerequisites not built); only `provider-relay.integration` was.
  The handoff's checks (IMP-01, 06, 10, 11) ran focused selections; these files were not among them.
- Required action: update these tests to the approved behavior (pass a `RunKeys` over the double into the host; the Key Vault text; the two C8 paths; the pre-close order with the HTTPS port last). Then run the unit and integration layers of the picked groups (`pnpm test-catalog:files <groups>`, server one file at a time) and record the result in the handoff; fix any other stale case the run shows.
- Classification: `Local Fix`, implementation (unit and integration tests; E2E stays with API/E2E).

### CR-003 — Low, category 11: Test Impact Plan misses five groups the diff changed

- Protects: TESTING.md "Using the test catalog" (the reviewer compares picked groups with the diff; fix the plan, and the catalog when it was wrong); candidate C-03.
- Problem: tests changed in `skills` (Codex thread config `provider` field), `extensions` (vault text, although the plan names `extensions` unaffected), `app-pages` (Settings → Key Vault link and `section=vault`), `ts-agent` (`clientPromise` → `providerClient`, listed as `ts-llm`), and `ts-tools` (only under Impact updates). Paths in the Test Plan row above.
- Required action: add these groups and their decisions to the handoff's Test Impact Plan. Check whether TEST-CATALOG.md "Changes that reach other features" should name `app-pages` for a Settings section rename and `skills` for a Codex thread config change; correct it in this ticket if so.
- Classification: `Local Fix`, implementation.

### CR-004 — Low, category 10: an error text names the removed setting `VERTEX_AI_SEARCH_SERVING_CONFIG`

- Protects: C7 (the setting moves into the key's `servingConfig` and is removed); candidate C-04.
- Problem: `autobyteus-ts/src/tools/search/vertex-ai-search-strategy.ts:19-20` says "VERTEX_AI_SEARCH_SERVING_CONFIG must include a full serving config path …". The value now comes from the Vertex AI Search key's serving config in Key Vault (`search-provisioning-service.ts:17-26`), and `KeyVault` accepts any non-empty value (`key-vault.ts:235-236`), so the owner can reach this text and be told to change a setting that no longer exists. `vertex-ai-search-strategy.test.ts:84` asserts it.
- Required action: name the Key Vault field ("The Vertex AI Search serving config must be a full path like …") and update the test.
- Classification: `Local Fix`, implementation.

## Follow-ups

- Follow-ups this review added: None. (The same case-sensitive comparison protects the database files in the denied list; CR-001's fix covers them in the same function.)

## Classification

- `Local Fix` (implementation): CR-001, CR-002, CR-003, CR-004. No Design Impact or Requirement Gap.

## Recommended Recipient

- Implementation Engineer, `/implementation_engineer` (source review identifies implementation-owned Local Fixes before executable coverage).

## Residual Risks

- For the Solution Designer, not a finding (C-07): an application's agent stream gets the failed turn's `message`. For a key problem that message is the English text of `key-problem.ts`, with the sharing node's name and address and the key's label (`application-agent-stream-event-projector.ts:43-46`, `secret-management-provider-api-key-resolver.ts:45`). The design's row "Left as it is" gives as its reason that an application must not learn another node's address or a label; DS-007 puts this text in the message by design. Worth one sentence in the design on which one holds.
- E2E and harness: +20 server type diagnostics and 6 stale imports (IMP-12, IMP-13) must be migrated by API/E2E before any gate is green; the packaged isolated-launch marker needs a fresh desktop build (IMP-14).
- Root `AGENTS.md` and `TESTING.md` still instruct the folder test vault; on this branch that value stops a test start (`TEST_VAULT_ADDRESS_INVALID`). Live checks with real keys on step 2 stay open until the Solution Designer provisions from `deafd36340` (DEC-042).
- Not exercised here: two machines over a LAN, Docker published port, Windows certificate ACLs, real Codex/Claude/Grok/Antigravity runs, release upgrade of a real vault.

## Checks Run

macOS, Node 22.23.1, 2026-12-20, isolated `HOME=/tmp/cr779c/home`, synthetic values only, no real vault read.

| Check | Command / Method | Result |
| --- | --- | --- |
| Module graph | `pnpm check:module-cycles --ticket` on `7b0dd0a604` | exit 0; 0 new reciprocal pairs; 7 in-group notes dispositioned above |
| Build | `pnpm -C autobyteus-ts build` | OK |
| Focused server tests (search hits) | `pnpm exec vitest run tests/integration/credential-proxy/provider-relay.integration.test.ts tests/integration/runtime-management/claude/client/claude-sdk-client.integration.test.ts tests/unit/config/app-config.test.ts tests/unit/integrations/github/github-access-rule.test.ts` | 1 file failed (5 cases, CR-002), 2 passed, 1 skipped (gated) |
| Server unit, whole suite | `pnpm test:unit` | stopped after 154 files: machine load 37 on 10 cores (TESTING.md "Machine load"); one failure seen (`server-runtime-app-data-migration-gate.test.ts`, CR-002) |
| Narrow server unit set | 121 files: the ticket's changed unit tests plus unchanged unit tests that name a changed owner, one worker | 2 files failed, 119 passed; 3 of 1496 cases failed: migration gate (2), `studio-preclose-order` (1), both CR-002 |
| Server integration, picked groups | 24 files: changed integration tests plus unchanged ones naming a changed owner | not run: load 27 and `test:integration:prepare` outputs missing; left to CR-002's required run |
| Case handling | `node -e` with `fs.realpathSync` and `fs.realpathSync.native` on a temp file | CR-001 evidence |
| Test catalog vs plan | `pnpm test-catalog:files <picked groups>` vs `git diff --name-status` | CR-003 |

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1 = 7 (CR-001), category 10 = 9.5 (CR-004), category 11 = 8 (CR-002, CR-003)
- Recommended Recipient: `/implementation_engineer`
- Notes: the architecture of both steps holds: pin before write, the admission exception, C6 rules, C2 ordering, C7 ordering and retry, run and relay lifecycle and the Codex resume steps read correctly. The four fixes are local. After them: source review again (targeted), then API/E2E.
