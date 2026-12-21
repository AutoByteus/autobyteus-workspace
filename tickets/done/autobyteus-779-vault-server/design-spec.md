# Design Spec: Key Vault (autobyteus-779, part 2)

## Solution And Approval Basis

- Current solution revision ID: `SR-036` (new MCP values reach the gateway, CRR-007; SR-035: refused starts, inputs and restores, IR-003; SR-034: every ERROR of a run with a key problem, ARCH-REV-005; SR-033: every place an application reads a run's error, ARCH-REV-004; SR-032: C11 texts after CRR-003; SR-029 revised for ARCH-REV-002)
- Approved requirements: `requirements-doc.md`, approved by the founder on 2026-12-19 (`SR-005`), changed since with his words up to `SR-026`; DEC-038 to DEC-040 decided by the Solution Designer within that direction
- Behavior-defining supplement: the Product Team's design, revision 20 (`915ede80`), `ui-ux-spec.md` and `ui-copy.md`; passed the Solution Designer's check, accepted by the founder, 2026-12-20: "wonderful i tested pass. now you can continue your job"; integrated as `44d4652f`: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/vault-settings-779/`
- User approval of the design: the founder accepted the data model on 2026-12-20 ("if you think that the relationship is clean, then that's fine"); no further approval asked for
- Design status: `Ready`; for architecture review
- Investigation notes: `investigation-notes.md` (F-1 to F-43). Data contract: `data-contract.md` (C1 to C13)
- Authorities read: `references/design-principles.md`, `references/design-examples.md` (3, 9, 10, 12), the repository's `DESIGN.md`, `docs/design-cases.md` (titles), `autobyteus-server-ts/docs/design/data_migration_guideline.md`, `node_access_model.md`, `startup_initialization_and_lazy_services.md` (2026-12-19 and 2026-12-20)
- Conflicts between project and general principles: none

Paths below are under `autobyteus-server-ts/src/` unless they start with a package name. `ts/` means `autobyteus-ts/src/`, `web/` means `autobyteus-web/`.

## Current-State Read

- **One vault per node.** `SecretManagementService` (`secret-management/services/secret-management-service.ts:36`) authorizes a consumer by the catalog, and encrypts, reads and removes one entry per fixed ID. Every feature asks it. It also knows test vaults: `SecretVaultRuntime.initialize` (`secret-management/secret-vault-runtime.ts:40`) opens either the application vault or a test vault folder.
- **A provider has one key.** Saving is spread over three services: `LlmProviderService.setProviderApiKey` and `saveQwenConfiguration` (which rolls back by hand when the address cannot be saved), `GeminiConfigurationService.saveOptionConfiguration`, `SearchProvisioningService.saveConfiguration`. Qwen's address and the Vertex serving config are node settings beside the key.
- **Two ways to give a runtime its credential.** Directly: native clients resolve the key themselves; Claude can get it in its environment. Through the node's credential proxy: the runtime gets a local address and a pass, and the proxy adds the key. DeepSeek Harness does this on every node, and Claude, Codex and Grok do on relayed nodes. One method decides: `DefaultProviderRelayAccess.routeFor` (`credential-proxy/provider-relays/provider-relay-access.ts`). Antigravity has no such route.
- **When a key is read:** native at the first call of each client, the proxy at every call. So a run on the proxy changes its key while it runs (F-36).
- **Requests to a node** pass `NodeAccessGate.decide` (`api/security/node-access-gate.ts`): network admission, credential, route permission. Every node speaks only `http`.
- **Constraints:** the vault opens before the app-data migrations; a failed migration never stops a start; nodes of different versions work together; no key in an environment, a log, an event or a file.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`. Server, `autobyteus-ts`, web, tests and launcher; about 35 new and 120 changed or removed files, most of the changed ones settings pages and test files
- Architectural risk: `High`. Key material travels between computers; a new client kind and an exception in the request gate; a migration of every node's vault; the launch of four runtimes
- Evidence: Change Scope and the file mapping below; `node_access_model.md` rule NA-3 changes
- Escalation trigger: any stored or exchanged field not in `data-contract.md`; a key that reaches a runtime's process; a second place that decides which key a run uses

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| Contract prototype | F-21, `probes/contract-prototype.mjs` | Index, sharing and client rules work on the real encryption code | C1 to C8 | fields added later |
| H-1, H-2 | F-29, `probes/*https*`, `probes/shared-port-in-fastify-probe.mjs` | `https` on the node's port, in a real Fastify with the real shutdown code | Node Https | Docker port, Windows |
| C-1 | F-31, F-32 | A pass per Codex conversation in one shared process; another provider name is refused at resume | Codex with a key; DEC-039 | a real account change |
| C-2 | F-43 | While the app-server keeps running, a resume keeps the old route and pass unless the conversation is unsubscribed first; back to the sign-in is never refused | the three steps at `resumeRemoteThread` | a ChatGPT sign-in (tried with an API key login of the same provider) |
| A-1 | F-30 | Antigravity works with address and pass | One launch form for UC-014 and UC-015 | a tool call |
| Code | F-34 | Lost sessions are renewed already | DEC-039 without a new mechanism | none |
| Code | F-38 to F-40 | Standalone host, phone and GraphQL, import | Proxy in the standalone host; REST for the owner; import rule | none |
| Real refusals | F-41 | Gemini and xAI answer 400 for a wrong key, the others 401 | `refused-api-key.ts` | none |
| Code | F-42 | A run whose runtime has ended is restored at the next input or Continue | Codex after a refused key, without a new mechanism | none |
| Cycle check | simulated imports on a throwaway clone | 0 new folder pairs with the page's owners in `key-vault/` | folder placement | none |
| Ticket 219 | F-37 | Same proxy idea, held and far behind | Reuse of the idea, not of the code | which ticket merges first |

## Intended Change

A purpose ("Anthropic API key") gets a *keyring* of labelled keys with one in use. A node takes its keyrings from its own vault or from another node's vault. A run takes its key once and keeps it. Claude, Codex, Grok and Antigravity can use that key through the node's credential proxy. One page in Settings manages all of it.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-010, UC-013 to UC-016, UC-019, UC-020; UC-017 and UC-018 unchanged. Areas: `secret-management`, `credential-proxy/provider-relays`, the launches of Codex, Claude, Grok and Antigravity, the request gate, the node's listener, one migration, failed turns, `ts/secrets`, Settings in the web app, test support and the isolated launcher
- Derived consumers of the changed structures:
  - provider key status (`LlmProviderService`, Gemini setup, search status, relay offer, agent runtimes): keep `getStatusForConsumer`, which now means "has a key in use"
  - failed turn: the table "Where `key_problem` Travels"
  - `ClientIdentity`: the `switch` in `clientIdentityId`, the permission table, the node access document
- Deliberately left alone: login-token relays; the peer relay's messages (DEC-038); MCP, application and integration secrets; custom providers stay the node's own; the app window's, phone's and tools' connections stay `http`; Docker image; the pages Local Tools, MCP Servers and Server Settings (REQ-021)
- Follow-ups: FU-001 to FU-004

## Terminology

Words of `data-contract.md` ("Words"). Besides them: **key problem** (C11), and **the run's keys**: the keys a run has taken, one per keyring, until it stops or the provider refuses one.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current path | Target path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | New | none; three forms show "configured" | Key Vault page → `/rest/vault` → `KeyVault` → `NodeKeyrings` | DS-001 |
| UC-002, 004 | New, Changed | three save services, one entry | page → `KeyVault` → `OwnKeyrings` → one transaction; the first Gemini mode or search service becomes active | DS-001 |
| UC-003 | New | none | page → `KeyVault` → in use or this node's choice; next run: DS-002 | DS-001, DS-002 |
| UC-005, 006, 010 | New | none | page → `KeyVault` → `VaultSharing` | DS-004 |
| UC-007 | New | none | page → `KeyVault` → `SharedVaultClient` test → `VaultConnectionStore` | DS-005 |
| UC-008 | New | own vault only | run → `RunKeys` → `NodeKeyrings` → `SharedVaultClient` → the sharing node | DS-002, DS-003 |
| UC-009 | New | none | as UC-008, answered from memory; otherwise a key problem | DS-003, DS-007 |
| UC-013 | Changed | test vault folder | the test address replaces the node's connection; same client | DS-003 |
| UC-014 | Changed | Claude in its environment, others sign-in only | setting → `routeFor` → address and pass → proxy → `RunKeys` | DS-006 |
| UC-015 | Changed | refused | the same launch; the proxy sends the call to the relay node as today | DS-006 |
| UC-016 | Changed | none | migration at startup | DS-009 |
| UC-017 | Passing | `SecretManagementService` → entry | unchanged | none |
| UC-018 | Passing | `provider-relay-peer-handler.ts` → `resolveForUse` per call | unchanged call; the value comes from `NodeKeyrings` | DS-002 |
| UC-019 | Changed | each owner's own page | page → `OtherSecrets` → the owner's own service | DS-008 |
| UC-020 | Changed | two stacked menus | the Product Team's design | DS-010 |

## Relevant Supplemental Artifacts

| Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `data-contract.md` | every record and message | REQ-002 to 010, 013, 015, 017, 019 | the contract of this design | validated with prototypes |
| Product design, revision 20 | screens, texts, states | REQ-001, 019, 020, 021 | the web part follows it | accepted |
| `probes/` | proof | REQ-003, 008, 015 | not part of the product | done |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement`
- Current design issue found: `Yes`
- Triggers that fire:
  - *Two owners of one fact:* a provider's key is written by three services, each with its own rollback → one owner, `OwnKeyrings`
  - *A value split over two stores:* key in the vault, address in a setting → both in the key's record
  - *Two ways for one thing:* Claude's key in its environment beside the proxy → only the proxy
  - *Behavior by kind repeated:* `RELAYED_RUNTIME_KINDS` (`agent-runtime-sign-in-reader.ts:7`) repeats `RUNTIME_RELAY` → the route decides
- Deliberate deviations: none
- Root cause: `Duplicated Policy Or Coordination`
- Refactor needed now: `Yes`, limited to those four
- Deferred: ticket 219's rule for child environments (its own ticket)

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Location: `data-contract.md`, C1 to C13. Accepted by the founder in SR-024; since then only derived answers were added (C9 `auth`, C13).

| UC ID | Step (refusals included) | Reads | Writes | Served |
| --- | --- | --- | --- | --- |
| UC-001 | open page; vault unreadable; index missing | C1, C2, C13 | – | Yes: `KEY_INDEX_MISSING` added |
| UC-002 | add; same label; Qwen test fails | C1 | C1 and the entry | Yes |
| UC-003 | Use on own and on connected node; key gone meanwhile | C1 or C4 | `inUse` or `keyChoices` | Yes |
| UC-004 | rename, new value, remove the key in use | C1 | C1 and the entry | Yes |
| UC-005, 006, 010 | on, off, create, rename, remove, last use | C3, C10 | C3 | Yes; refusal with sharing off now also reaches a local network (C6 changed) |
| UC-007 | connect; wrong node; refused; off; not reachable; incomplete key; node is sharing | C4, C6 | C2 | Yes: `VAULT_SHARING_AND_CONNECTION` added |
| UC-008, 009 | read; changed meanwhile; outage; restart during an outage | C4, C6 | – | Yes |
| UC-013 | test address; no access key file | C8 | – | Yes |
| UC-014, 015 | choose; no key; provider refuses the key | C9, C11 | setting | Changed: C9 gave the key to the runtime, now address and pass |
| UC-016 | update; failure; older build | today's entries and settings | C1, C9 | Yes: the moved settings added to C7 |
| UC-019 | list; save; refused | C12 | the owner's record | Yes |

- Checks run: V-1 to V-6, H-1, H-2, C-1, A-1 (contract, "Validation").

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Subject: encrypted entries in `<app-data>/db/production.db` (at most 17 fixed provider and search entries per node) and three settings
- Change: a new encrypted entry `vault.keyrings`; the entries themselves stay as they are
- Decision: `Migration Required` (contract C7 gives the reason)
- Supports: AC-011, REQ-012

### Migration Plan

- Trigger and owner: startup, `app-data-migrations/migrations/label-saved-keys/`; last in the registry, ID with the date of the merge, after `20261216_remove_old_model_routing_logs`; also in `released-migration-order.json`
- Ports it gets from the registry (interfaces in `app-data-migrations/domain/`, like `secret-removal-owner.ts`): `KeyringIndexWriter` (which fixed entries exist; write the index once) and `ServerSettingMover` (read the effective value, set, remove). It imports neither the vault nor the settings code
- The Claude setting goes first: it does not need the index, so Claude keeps its key mode even when the index cannot be written
- Restart-safe: index written already → that step is skipped; a moved setting is removed only after the index with its value is saved
- Earlier migrations: none reads or writes provider keys or these settings, so none needs a change
- Failure: FAILED in Server Settings → Migrations, entries untouched, tried again at the next start; until then provider keys answer `KEY_INDEX_MISSING` (no second reader of the old form)
- Release note: `CLAUDE_AGENT_SDK_AUTH_MODE=auto` with an inherited `ANTHROPIC_API_KEY` becomes sign-in
- Old and new version at once: not possible on one data folder (existing lock). Going back to an older build: contract C7
- Tests: small made-up vaults (none, one, all entries, Gemini with two, the three settings, failure between the steps)

| Step | From | To | Validation | Failure |
| --- | --- | --- | --- | --- |
| 1 | `CLAUDE_AGENT_SDK_AUTH_MODE=api-key` | `AUTOBYTEUS_CLAUDE_AUTH=api-key` | read back | step repeated |
| 2 | present fixed entries, `QWEN_BASE_URL`, `VERTEX_AI_SEARCH_SERVING_CONFIG` | `vault.keyrings`, each key "Default" and in use | read back | nothing written |
| 3 | the three old settings | removed | – | step repeated |

## Data-Flow Spine Inventory

| Spine | Scope | Use cases | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001–004 | – | click on the page | index and value saved | `KeyVault` | one place to manage |
| DS-002 | Primary | 003, 008, 018 | – | a run's first model call | the provider gets the key | `RunKeys` | the key of a run |
| DS-003 | Primary | 008, 009, 010, 013 | – | a connected node needs a list or value | the sharing node's answer | `SharedVaultClient` | keys travel |
| DS-004 | Primary | 005, 006, 010 | – | switch or "Create access key" | `sharing.json` saved | `VaultSharing` | who may read |
| DS-005 | Primary | 007 | – | Connect | connection saved | `KeyVault` | trust is set once |
| DS-006 | Primary | 014, 015 | – | a run of an external runtime starts | its call reaches the provider with the key | `ProviderRelayAccess` | no key in a runtime |
| DS-007 | Return-Event | 008, 009, 014 | DS-002 at `RunKeys`, DS-006 at the proxy route | a key is missing or refused | the failed-turn card | `AgentTurnFailures` | what to do |
| DS-008 | Primary | 019 | – | Save in Others | the owner's secret saved | `OtherSecrets` | rules stay with the owner |
| DS-009 | Primary | 016, 013 | – | server start | keyrings ready | `SecretVaultRuntime` | order at startup |
| DS-010 | Primary | 020 | – | Settings on a phone | the chosen page | `pages/settings.vue` | navigation |
| BL-1 | Bounded Local | 008, 009 | DS-003 at `SharedVaultClient` | request for a key | held list and values | `SharedVaultClient` | 60 s and 24 h rules |
| BL-2 | Bounded Local | 005, 008 | DS-003 at `NodeHttpsPort` | new connection | `http` or `https` handling | `NodeHttpsPort` | one port |
| BL-3 | Bounded Local | 002, 004 | DS-001 at `OwnKeyrings` | change | next change | `OwnKeyrings` | changes follow one another |

**Area:** the owners of the Ownership Map and the files of the Target Mapping.

## Primary Execution Spines

- DS-001: `Key Vault page -> key-vault-routes -> KeyVault -> NodeKeyrings -> OwnKeyrings -> VaultEntries -> database`
- DS-002: `Run -> model client or proxy route -> RunKeys -> SecretManagementService -> NodeKeyrings -> OwnKeyrings | SharedVaultClient -> model provider`
- DS-003: `SharedVaultClient -> https -> NodeHttpsPort -> NodeAccessGate -> shared-vault-routes -> VaultSharing -> OwnKeyrings -> VaultEntries`
- DS-004: `page -> key-vault-routes -> KeyVault -> NodeCertificate (first time) -> VaultSharing -> sharing.json`
- DS-005: `page -> key-vault-routes -> KeyVault -> NodeKeyrings -> SharedVaultClient (list) -> VaultConnectionStore -> VaultEntries`
- DS-006: `Run start -> runtime launch -> ProviderRelayAccess -> RunPassRegistry -> runtime process -> proxy route -> RunKeys -> provider`; on a relayed node the proxy route sends the call to the relay node instead
- DS-008: `page -> key-vault-routes -> OtherSecrets -> ApplicationConfigurationService | McpConfigService | IntegrationConnectionService -> VaultEntries`
- DS-008, MCP server saved (SR-036): `McpConfigService.saveDraft` commits → `McpServerInstanceManager.closeServerInstance(MCP_GATEWAY_EXECUTION_SCOPE_ID, serverId)`. New in `autobyteus-ts/src/tools/mcp/server-instance-manager.ts`: `closeServerInstance(agentId, serverId)` detaches the one entry, then closes it, logging a failed close, as `cleanupMcpServerInstancesForAgent` does. The scope id moves to `mcp-gateway/mcp-gateway-scope.ts`, imported by the gateway executor and by `McpConfigService` (so the config service does not import the executor; the cycle check confirms). Runs' own instances are not touched; applications need nothing (C12). Test: API-03f (gateway gets the new value after a save without restart), a running in-process run keeps its instance, a run started after the save gets the new value, the MCP page's save does the same.
- DS-009: `server start -> SecretVaultRuntime -> VaultEntries open -> app-data migrations -> proxy listens -> runs restored`
- DS-010: `menu -> pages/settings.vue -> page`

## Return Or Event Spines

- DS-007, attached at DS-002 (`RunKeys`) and DS-006 (proxy route): `key missing | provider refuses the key (refused-api-key) -> RunKeys (the run's key problem) -> AgentTurnFailures -> TURN_FAILED with key_problem -> run record and stream -> failed-turn card`
  - *Continue:* `Continue -> the same run -> next model call -> RunKeys keeps no refused key and no failed lookup -> the key in use now`. Codex: `turn failed with a refused key -> the conversation ends its runtime -> Continue restores the run -> same key ID: resume | other: fresh session (DEC-039)`
  - *A start refused for a key problem* makes no turn: `prepareForRun -> error with the English text of key-problem.ts -> the app's message for a start that failed`

## Bounded Local Spines

- BL-1: `need a key -> list younger than 60 s? -> else fetch -> answer: keep | refusal: drop all | no answer within 5 s: use what is held, next question after 30 s at the earliest; nothing held: not reachable -> no usable key in a held list? ask once more -> key held for this addedAt and confirmed within 24 h? -> else read -> return`. One fetch at a time; waiting requests share it. A key refused by the provider makes the held list old.
- BL-2: `connection -> first byte 0x16 and a certificate exists? -> TLS handshake -> the server's own "connection" | else -> the server's own "connection" unchanged`. Connections that wait for their first byte or handshake belong to this owner; it closes them after 5 s and at shutdown.
- BL-3: `change -> wait for the change before -> read the index -> check -> write index and entry in one transaction`.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | The page asks for one change. `KeyVault` refuses it when the vault is another node's, except "Use", which then becomes this node's own choice. `OwnKeyrings` checks the label, writes index and value together. The page gets the changed keyring, and reloads the provider's model list as today | `KeyVault`, `NodeKeyrings`, `OwnKeyrings` | `KeyVault` | Qwen test, encryption |
| DS-002 | Whoever calls the provider for a run asks `RunKeys` with the run ID. The first time the key in use is read and kept; afterwards the same key comes back until the run stops or the provider refuses that key; the next call then takes the key in use now. A failed lookup is never kept. Another model of another provider takes that provider's key | `RunKeys`, `NodeKeyrings` | `RunKeys` | key problem |
| DS-003 | The client opens the TLS connection, checks the fingerprint, and only then sends the request. On the other side the gate lets this one address family through without the network check, because the connection is encrypted and the access key decides. `VaultSharing` checks that sharing is on and gives list or value | `SharedVaultClient`, `VaultSharing` | `SharedVaultClient` | transport, last use |
| DS-004 | The switch makes the certificate if there is none, then saves. "Create access key" returns secret and fingerprint as one text, once | `KeyVault`, `VaultSharing` | `VaultSharing` | addresses |
| DS-005 | A connect is one list request. Only a good answer is saved. Choices stay whose key still exists. A missing Gemini mode or search service is set when only one has a key; the same owner sets it when the first key of one is added | `KeyVault`, `NodeKeyrings` | `KeyVault` | |
| DS-006 | `routeFor` says where a runtime's calls go: its own sign-in, or the local proxy. With the proxy, the launch gives address and pass in the runtime's own way. The proxy route swaps the pass for the run's key, or sends the call to the relay node | `ProviderRelayAccess`, proxy route | `ProviderRelayAccess` | launch forms |
| DS-007 | `RunKeys` remembers why the run's last key request failed, or that the provider refused the key. Two places see a refusal: the proxy route, and the native model call; both ask `refused-api-key.ts`. When the turn fails, the one owner of failed turns adds it | `RunKeys`, `AgentTurnFailures` | `AgentTurnFailures` | English text |
| DS-008 | `OtherSecrets` lists what each owner declares and passes a new value to that owner's service | `OtherSecrets` | `OtherSecrets` | |
| DS-009 | The own vault opens first, the migration writes the index, then everything that needs keys starts. The connection to another vault is read when first needed, so a start never waits for another computer | `SecretVaultRuntime` | `SecretVaultRuntime` | migration |

## Spine Actors / Main-Line Nodes

`KeyVault`, `NodeKeyrings`, `OwnKeyrings`, `VaultEntries`, `SharedVaultClient`, `VaultSharing`, `RunKeys`, `ProviderRelayAccess`, the proxy route, the runtime launches.

## Ownership Map

```text
SecretManagementService (secret-management/services/secret-management-service.ts; existing, modified)
- Decides: which consumer may use which secret; whether the ID is a keyring or a single entry
- Holds or writes: nothing (Now: encryption, health and store; After: in VaultEntries)
- Creates / Starts / Publishes to: none (today's operation events stay)
- Used by: every consumer of a secret: DS-002, DS-006, UC-017
- Does not own: labels, the key in use, where keyrings come from (NodeKeyrings). It refuses to save or remove a keyring entry for a consumer

VaultEntries (secret-management/entries/vault-entries.ts; planned, taken out of SecretManagementService)
- Decides: the health of the own vault (READY, LOCKED, CORRUPT)
- Holds or writes: the encrypted entries, through SecretVaultStore; `write({ save, remove })` in one transaction
- Used by: SecretManagementService, OwnKeyrings, VaultConnectionStore
- Does not own: what an entry means

OwnKeyrings (secret-management/keyrings/own-keyrings.ts; planned)
- Decides: the rules of C1: unique label, first key in use, removing the key in use
- Holds or writes: the entry `vault.keyrings` and every key's entry; one change after another (BL-3)
- Publishes to: none
- Used by: NodeKeyrings, VaultSharing, secrets:import, the migration's port
- Does not own: another node's keys; who may read

NodeKeyrings (secret-management/keyrings/node-keyrings.ts; planned)
- Decides: where this node's keyrings come from (own or connected) and which key counts as in use here (keyChoices)
- Holds or writes: the connection, through VaultConnectionStore
- Creates: one SharedVaultClient per connection
- Used by: SecretManagementService (DS-002), KeyVault (DS-001, DS-005)
- On a node with a test address the connection is that address; connect, disconnect and use are refused (C8)
- Does not own: caching and transport (SharedVaultClient)

SharedVaultClient (ts/secrets/shared-vault-client.ts; planned)
- Decides: when to ask again, how long a value may be used, what a refusal drops (C6)
- Holds or writes: the list and values, in memory only
- Used by: NodeKeyrings; the key source of autobyteus-ts tests (UC-013)
- Does not own: this node's choices

VaultSharing (secret-management/sharing/vault-sharing.ts; planned)
- Decides: whether sharing is on; which access key is valid
- Holds or writes: `vault-sharing/sharing.json`, `lastUse` at most once an hour
- Publishes to: the gate's revocation sources, when an access key is removed
- Used by: NodeAccessGate (credential), shared-vault-routes (DS-003), KeyVault (DS-004)
- Does not own: the certificate; which key is in use

KeyVault (key-vault/key-vault.ts; planned)
- Decides: that a node never shares and is connected at once (DEC-013); that a connected node changes no keys;
  that the first key of a Gemini mode or search service makes it active (it calls the owner of that setting)
- Holds or writes: nothing itself
- Used by: key-vault-routes
- Does not own: the rules of the owners it calls

RunKeys (secret-management/run-keys.ts; planned)
- Decides: that a run keeps the key it took; that a refused key and a failed lookup are not kept
- Holds or writes: per run, in memory: one key per keyring and the last key problem
- Used by: native model clients, the proxy route (DS-002), AgentTurnFailures (DS-007)
- Does not own: when a run ends; the run managers release it together with the run's pass
  (agent-run-resource-manager.ts:137, agent-run-manager.ts:163)

NodeCertificate, NodeHttpsPort (node-https/; planned)
- Decides: NodeHttpsPort: http or https for a connection
- Holds or writes: NodeCertificate: `node-certificate/` (made once, 0600)
- Starts: NodeHttpsPort: the TLS handshakes; it ends those it still holds at close
- Used by: server-runtime (DS-003), KeyVault (DS-004: fingerprint)
- Does not own: who may do what (the gate)

ProviderRelayAccess (credential-proxy/provider-relays/provider-relay-access.ts; existing, modified)
- Decides: Now: direct or relay, by C1 of the relay and DeepSeek Harness. After: also by the setting "Sign-in or API key"
- Creates: passes, through RunPassRegistry
- Used by: every external runtime's launch, the native client, sign-in state
- Does not own: the key itself (RunKeys)

OtherSecrets (key-vault/other-secrets.ts; planned)
- Decides: the list of C12 and which service saves a row
- Holds or writes: nothing
- Does not own: any value or rule of the owners

AgentTurnFailures (agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts; existing, modified)
- Decides: as today; After: adds the run's key problem to the failure it makes

CodexThread and its manager (agent-execution/backends/codex/thread/; existing, modified)
- Decides: Now: a 401 asks Codex whether it is signed in. After: only in a conversation with the sign-in. With a key,
  the 401 is the key's; when that turn has failed, the manager ends the runtime like after a lost app-server
  (handleUnexpectedThreadClosure), after the failure is published
```

## Thin Entry Facades

| Facade | Owner behind it | Why | Must not own |
| --- | --- | --- | --- |
| `key-vault-routes.ts`, `shared-vault-routes.ts` | `KeyVault`, `OtherSecrets`; `VaultSharing` | HTTP form of C13 and C4 | rules |
| `SecretVaultRuntime` | creates and closes the owners above | one start, one close | which vault is used |

## Off-Spine Concerns

| Concern | Spine | Serves | Responsibility | Risk on the main line |
| --- | --- | --- | --- | --- |
| `shared-vault-https.ts` | DS-003 | `SharedVaultClient` | connect, check the fingerprint, then send (C6) | an access key sent to a stranger |
| `vault-access-key.ts` | DS-003 to 005 | client, `VaultSharing` | the form `vak_<secret>.<fingerprint>` | two parsers |
| `key-problem.ts` | DS-007 | `RunKeys`, `AgentTurnFailures`, the application stream | the type of C11, its English text (also for a start that is refused) and the application's text without label or vault | texts in every runtime |
| `refused-api-key.ts` | DS-007 | proxy route, native model call | says from status and error text whether the provider refused the key (C11) | a rule per runtime |
| `provider-client.ts` | DS-002 | the five native provider clients | asks the resolver at each call, rebuilds the client only when key or address changed, keeps no failure | five copies of `clientPromise ??=` |
| `qwen-key-check.ts` | DS-001 | `KeyVault` | test address and key (DEC-020), with today's `probeEndpoint` | saving an unusable key |
| addresses for sharing | DS-004 | `KeyVault` | C10 from network facts | |
| launch forms per runtime | DS-006 | each runtime | address and pass in the runtime's own way | |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision | Why new |
| --- | --- | --- | --- | --- | --- |
| Hashed, revocable credential | `hashSecret`, `mhub_`, `ClientRevocationSource` | `node-access`, `memory-sync` | hub credentials, verifier list | Extend: one more verifier | |
| Give a runtime no key | `prepareForRun`, `routeFor`, `pass` | `credential-proxy` | proxy and passes | Reuse | |
| End of a run | `revokeForRun` | `agent-execution` | two callers | Reuse the place | |
| Renew a conversation | `SavedRuntimeSessionMissingError` | `agent-execution` | 599 | Reuse | |
| Node addresses | `getNodeNetwork`, `server-address-candidate` | `remote-access`, `server-addressing` | both | Reuse | |
| Per-run key | `pinned`, `clientPromise`, `resolveForUse` | `ts/llm`, `credential-proxy` | one promise per client (it also keeps a failure), none per run | Create `RunKeys`; the five promises become one `provider-client.ts` | a model change or the proxy makes a new lookup |
| `https` on the port | `tls`, `certificate`, `selfsigned`, `https.createServer` | server, `private-network`, web | none | Create `node-https` | |
| Value with facts | `SecretValue` | `ts/secrets` | value only | Create `ResolvedKey` beside it | address and key belong together |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same everywhere | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| All keys of one purpose | keyring | Yes | Yes | "provider" on the screen | glossary |
| Whole feature on the screen | Key Vault (密钥库) | Yes | code keeps `vault` | Medium | glossary says so once |
| Credential for another node | vault access key (`vak_`) | Yes | Yes | "access code" is another thing | glossary |
| A run's kept keys | `RunKeys` | Yes | Yes | Low | – |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Save a provider key | `LlmProviderService`, `GeminiConfigurationService`, `SearchProvisioningService` | One owner | `OwnKeyrings` | their key saves go away |
| 1 | Qwen address | setting, `resolveQwenBaseUrl`, key | One owner | the key's record | setting and environment read go away |
| 1 | Which key is in use | `OwnKeyrings.inUse`, `NodeKeyrings.keyChoices`, `RunKeys` | Separate owners | the vault's choice, this node's choice, a run's choice are three facts of C1, C2 and REQ-003; changing "a run follows at once" touches only `RunKeys` | – |
| 1 | Held values | `SharedVaultClient`, `RunKeys` | Separate owners | the first may drop a value after a refusal; a running run keeps its key (REQ-003, REQ-009 "start no new run"). Changing the 24 h limit touches only the client | – |
| 1 | Direct or proxy | `routeFor`, `relay.use: "whenRelayed"`, `RELAYED_RUNTIME_KINDS`, `CLAUDE_AGENT_SDK_AUTH_MODE` | One owner | `routeFor` | the other three go away |
| 2 | Sharing on and connected | `VaultSharing`, `NodeKeyrings` | One owner | `KeyVault`: changes of either follow one another there | neither checks the other |
| 2 | Codex provider name | launch for relayed nodes (process), conversation (new) | One owner | `codex-relay-provider.ts` writes the provider for a conversation; the process keeps only the login-token form | API-key part of the process launch goes away |
| 2 | Vault health | `VaultEntries`, connection state of the client | Separate owners | own database against another computer; C13 shows one or the other | – |
| 3 | Settled: nothing new | | | | |

## Ownership Boundaries

- Consumers of a secret know `SecretManagementService` and, for a run, `RunKeys`. They never learn whether the key came from another node.
- The page knows `KeyVault` and `OtherSecrets`.
- `OwnKeyrings` is the only writer of keyring entries; `VaultEntries` the only code that encrypts.
- Only `SharedVaultClient` speaks to another node's vault, only `VaultSharing` answers one.
- The gate decides who a request is from; `shared-vault-routes` never reads a credential.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden | If too thin |
| --- | --- | --- | --- | --- |
| `SecretManagementService` | catalog, `NodeKeyrings`, `VaultEntries` | all consumers | reading `vault.keyrings`, a fixed entry name outside the catalog | add a method with the consumer |
| `RunKeys` | the kept keys | proxy route, native client | `resolveForUse` for a run's model call | – |
| `KeyVault` | `NodeKeyrings`, `VaultSharing`, certificate | page routes | routes that call `OwnKeyrings` | add a command |
| `SharedVaultClient` | `https`, cache | `NodeKeyrings`, test key source | `fetch` to `/rest/vault/shared` | – |

## Dependency Rules

| From | To | Used by | Rule |
| --- | --- | --- | --- |
| `api/rest/vault/key-vault-routes` | `KeyVault`, `OtherSecrets` | DS-001, 004, 005, 008 | Allowed |
| `api/rest/vault/shared-vault-routes` | `VaultSharing` | DS-003 | Allowed |
| `key-vault/KeyVault` | `NodeKeyrings`, `VaultSharing`, `node-https/NodeCertificate`, network facts, Gemini and search settings | DS-001, 004, 005 | Allowed |
| `secret-management/**` and the services that `key-vault/` uses | `key-vault/**` | – | Forbidden: only its routes and the compositions import it |
| `NodeKeyrings` | `OwnKeyrings`, `VaultConnectionStore`, `ts/secrets/shared-vault-client` | DS-002, 005 | Allowed |
| `VaultSharing` | `OwnKeyrings` | DS-003 | Allowed |
| `OwnKeyrings`, `VaultConnectionStore` | `VaultEntries` | DS-001, 005 | Allowed |
| `SecretManagementService` | `NodeKeyrings`, `VaultEntries`, catalog | DS-002 | Allowed |
| `RunKeys` | `SecretManagementService` | DS-002 | Allowed |
| `credential-proxy/provider-relays` | `RunKeys` | DS-006 | Allowed |
| `agent-turn-failures` | a function `keyProblemOf(runId)` given by the composition | DS-007 | Allowed |
| `key-vault/OtherSecrets` | the three owners' services | DS-008 | Allowed |
| `compositions/node-access-composition` | `VaultSharing` (verifier and revocation source) | DS-003 | Allowed |
| `migrations/label-saved-keys` | only `app-data-migrations/domain` ports | DS-009 | Allowed |
| `secret-management/**` | `credential-proxy/**`, `agent-execution/**`, `llm-management/**`, `agent-tools/**`, `mcp-server-management/**`, `application-platform/**` | – | Forbidden (back edge): all of them import it |
| the five shared-vault files of `ts/secrets` | `node:sqlite`, `ts/secrets/vault/**` except ID types | – | Forbidden (a client needs no local vault) |
| runtime launches | any secret value | – | Forbidden (REQ-008) |

| Contract at runtime | Owner | Who imports it | Spine |
| --- | --- | --- | --- |
| messages of C4 | `ts/secrets/shared-vault-messages.ts` | client, `shared-vault-routes` | DS-003 |
| `KeyProblem` (C11) | `ts/secrets/key-problem.ts` | `RunKeys`, client, failed-turn payload | DS-007 |
| `key_problem` on the wire to team and Org windows | `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts` (`TURN_FAILED`) | as today | DS-007 |
| `TURN_FAILED` | `agent-execution/domain/turn-failure-payload.ts` | as today | DS-007 |

Collaborators come through constructors from `compositions/build-studio-server.ts` and the standalone host. Process-wide bindings used: `getSecretVaultRuntime()` and `setProcessProviderRelayAccess` (both exist, set before the server listens, missing ones throw). New ones: none.

Checked on 2026-12-20 with `scripts/module-cycles/check.mjs` on a throwaway clone with these imports, those inside `autobyteus-ts` included: exit 0, no new reciprocal folder pair at depth 1, 2 or 3.

### Where `key_problem` Travels

Each hop rebuilds the failure field by field, so each one is named. The field is optional and sent only when there is a problem.

| Part | Files | Decision |
| --- | --- | --- |
| Origin | `agent-execution/domain/turn-failure-payload.ts`, `events/processors/lifecycle-status/agent-turn-failures.ts` | add; `readTurnFailedPayload` reads it. With a key problem, `AgentTurnFailures` sets `message` to `keyProblemText` and logs the provider's own text (C11) |
| Live, one agent | `services/agent-streaming/agent-run-event-message-mapper.ts` | pass on |
| Live, team and Org | `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts`; `agent-collaboration/execution/events/{agent-presentation-event,agent-presentation-message-projector,collaboration-agent-presentation-adapter}.ts`; `agent-team-execution/domain/team-agent-event.ts` | pass on; the strict schema gets the optional field |
| Written to the run's record | `agent-memory/domain/memory-recording-models.ts`, `store/external-runtime-memory-writer.ts`, the recorder and accumulator that fill it, `ts/memory/models/raw-trace-item.ts` | pass on |
| Read back | `agent-memory/domain/models.ts`, `services/raw-trace-record-normalizer.ts`, `agent-execution/turn-failures/turn-failure-records.ts`, `run-history/projection/{historical-replay-event-types,history-run-events}.ts`, `projection/transformers/turn-failure-replay-placement.ts` | pass on |
| Web | `services/agentStreaming/protocol/messageTypes.ts` and its parser, `handlers/turnFailureHandler.ts`, the presentation projector and history window, `types/segments.ts`, `TurnFailureSegment.vue`, `demo/world/historyFrames.ts` | show it |
| Run's `ERROR` | `agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer.ts` (it already asks `keyProblemOf(runId)` for each event) | every `ERROR` while the run has a key problem, diagnostic ones too, gets `key_problem` and `message` = `keyProblemText` (C11). `RunKeys` and `noteRefused` record the problem before the `ERROR` is emitted |
| Team and Org, `ERROR` | `agent-team-execution/domain/team-agent-event.ts` (`TeamAgentErrorDetails`), `agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts` (`ERROR`), `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts` (`errorCommon`, optional field) | pass on |
| Application, live | `application-agent-streaming/services/application-agent-stream-event-projector.ts` (single agent and team member) | `ERROR.message` = `applicationErrorText(message, key_problem)` |
| Application, read back | `application-agent-communication/services/application-agent-conversation-mapper.ts` (`turn_failure`) | the same, from the stored record's `key_problem` |
| Application, run failed | `agent-execution/services/agent-run-service.ts` and `agent-team-execution/services/team-run-service.ts` (the failure listeners that fill `errorMessage`; the team's takes every member `ERROR`, diagnostics included, from `TeamAgentErrorDetails`), so `application-run-observer-service.ts` stores and sends `RUN_FAILED` and `lastErrorMessage` without label, node name or address | the same, from the `ERROR`'s `key_problem` |
| Application, start refused | `application-orchestration/services/application-run-binding-launch-service.ts` (`startAgent`, `startAgentTeam`) | the launch answers the application with `applicationErrorText(message, keyProblemOfError(error))` |
| Member start, owner side | `agent-collaboration/execution/backends/configured-agent-execution-{handle,support}.ts` (`describeActivationFailure`, `startForInput`, `postMessage`, the `readiness_failure` card), `collaboration-agent-execution-event.ts`, `collaboration-agent-presentation-event-adapter.ts` (`readiness_failure` → `ERROR`) | keep the owner's full text; add `keyProblemOfError(cause)` to the activation result, the returned refusal (`AgentOperationResult.keyProblem`) and the card; the adapter puts it on the `ERROR` (`TeamAgentErrorDetails`, SR-034), so `RUN_FAILED` and `lastErrorMessage` follow the existing team listener |
| Application, every refusal or error from a run | `application-orchestration/services/`: `application-orchestration-host-service.ts` (the four `REJECTED` inputs, agent and team), `application-run-binding-continuation-service.ts` (`RUN_NOT_RESTORED`, also before input and Continue), `application-run-control-service.ts`, `application-orchestration-recovery-service.ts`, `application-reentry-service.ts` | **Rule at the application boundary:** wherever text from a run's error, refusal or rejection is given to an application or stored for it, it is `applicationErrorText(text, keyProblem)`, the problem taken from the result's `keyProblem` or `keyProblemOfError(error)`. The input dispositions of the agent and team services pass `keyProblem` on. A place found later follows the same rule without a design change; the implementation handoff lists every place it changed |
| Left as it is | `model-routing/services/switch-proposals.ts`, `run-events/detectors/usage-limit-detector.ts` | no change |

One test sends a failure with a key problem through each live path and through write and reopen. Its `message` is `keyProblemText`, also for a key the provider refused (API-04h); an application sees no label, node name or address in the live stream, a conversation read back, `RUN_FAILED`, `lastErrorMessage`, a refused start, a rejected input (first input to a team member, also after attach) or `RUN_NOT_RESTORED` (reopen before an input and before Continue), for a missing and a refused key, for a single agent and a team member; the owner's window keeps the full text.

## Interface Boundary Mapping

| Interface | Subject | Does | Identity | Notes |
| --- | --- | --- | --- | --- |
| `SecretManagementService.resolveForUse(consumer)` | one secret | value for a trusted consumer | consumer | unchanged for callers; for a keyring the key in use. Failure is a `SecretVaultError` with a `keyProblem` |
| `SecretManagementService.resolveKey(consumer)` | key in use | `ResolvedKey { keyring, keyId, label, value, baseUrl?, servingConfig? }` | keyring consumer | for `RunKeys`, search |
| `SecretManagementService.describeKey(consumer)` | key in use | `{ label }` or `{ problem }`, no value | keyring consumer | Agent Runtimes page, C9 |
| `RunKeys.keyFor(runId, consumer)` | a run's key | `ResolvedKey`, the same until `release(runId)` or its refusal | run ID and consumer | in memory, so cheap at each call |
| `RunKeys.noteRefusedByProvider(runId, key)`, `problemOf(runId)` | key problem | DS-007 | run ID and the refused key | drops exactly that key, so a late refusal of an earlier key changes nothing; a later good call clears the problem |
| `ProviderApiKeyResolver.noteRefused?(key)` | refused key | native → `RunKeys` | the key it handed out | optional; `BaseLLM.sendMessages` and `streamMessages` call it before they throw, so compaction is covered; the resolver knows the run |
| `NodeKeyrings.list / resolve / use / connect / disconnect` | this node's keyrings | DS-001, 002, 005 | keyring ID, key ID | `check()` for "Check again"; `askAnew()` after a refused key |
| `VaultSharing.verify(secret)`, `list()`, `read(keyring, keyId)` | shared keys | DS-003 | access key; keyring and key ID | |
| `ProviderRelayAccess.routeFor(runtimeKind)` | route | `direct`, `relay`, `unavailable` | runtime kind | now for Antigravity too |
| `ProviderRelayAccess.prepareForNode(relayId, runtimeKind)` | node pass | model lists outside a run | runtime kind | now also with API key on a node that is not relayed |
| REST of C13 and C4 | | | keyring ID, key ID, access key ID | |

`VaultEntries` is not a wrapper: it takes encryption and health out of the service so that index, connection and single entries share them.

## Interface Boundary Check

| Interface | Singular | Identity explicit | Risk | Action |
| --- | --- | --- | --- | --- |
| `resolveForUse` and `resolveKey` | Yes | Yes | Low | two methods, because single entries have no label |
| `RunKeys.keyFor` | Yes | Yes | Low | – |
| `PUT …/in-use` | Yes: "use this key on this node's page" | Yes | Medium: two meanings by vault | C13 says both; the page words them differently |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `secret-management` | entries, keyrings, sharing, connection, the runs' keys | 001–005, 007, 009 | Extend |
| `key-vault` | the page's owners: commands, others, Qwen test, addresses | 001, 004, 005, 008 | Create New: it knows neighbours that all build on `secret-management` |
| `ts/secrets` | client and messages | 003 | Extend (tests of `autobyteus-ts` need it too) |
| `node-https` | certificate, port | 003 | Create New |
| `credential-proxy/provider-relays` | route, pass, forwarding | 006 | Extend |
| `api/security`, `node-access` | client kind, admission exception, permissions | 003 | Extend |
| `app-data-migrations` | index, moved settings | 009 | Extend |
| runtime backends | launch forms | 006 | Extend |
| `web/components/settings/vault`, `web/stores/keyVaultStore.ts` | the page | 001, 004, 005, 008, 010 | Create New |

## Draft File Responsibility Mapping

The first pass had one `keyrings.ts` for own and connected keys, and the connection inside `SecretManagementService`. Splitting them keeps caching out of the index owner and the role rule (DEC-013) in one place. The final mapping follows.

## Reusable Owned Structures Check

| Structure | File | Owner | Why shared | Must not become |
| --- | --- | --- | --- | --- |
| `KeyringSummary`, `KeySummary` (C4 without value) | `ts/secrets/shared-vault-messages.ts` | shared vault | client, routes, page answer | a place for `entryId` |
| `ResolvedKey` | `ts/secrets/resolved-key.ts` | `ts/secrets` | server and clients | a stored record |
| `KeyProblem` | `ts/secrets/key-problem.ts` | `ts/secrets` | server, client, web wire | a general error type |
| access key form | `ts/secrets/vault-access-key.ts` | shared vault | both ends | |

## Shared Structure Tightness Check

| Structure | One meaning per field | No redundancy | Overlap risk | Action |
| --- | --- | --- | --- | --- |
| Index (C1) | Yes | Yes | Low | `baseUrl` and `servingConfig` each for one keyring; a third one is the moment for a common form |
| `ResolvedKey` | Yes | Yes | Low | – |
| `KeyProblem` | Yes | Yes | Low | `errorKind` stays for usage limits |

## Final File Responsibility Mapping

New files. One file per owner; each is named after what it owns.

| File | Owner | Concern |
| --- | --- | --- |
| `secret-management/entries/vault-entries.ts` | `VaultEntries` | encrypt, decrypt, health, `write({ save, remove })` |
| `secret-management/keyrings/keyring-index.ts` | `OwnKeyrings` | the record of C1, its parser and rules |
| `secret-management/keyrings/own-keyrings.ts` | `OwnKeyrings` | changes of the index |
| `secret-management/keyrings/vault-connection-store.ts` | `NodeKeyrings` | C2 |
| `secret-management/keyrings/node-keyrings.ts` | `NodeKeyrings` | source and choice |
| `secret-management/sharing/vault-sharing.ts`, `vault-sharing-file.ts` | `VaultSharing` | C3 and its file |
| `key-vault/key-vault.ts`, `qwen-key-check.ts`, `sharing-addresses.ts` | `KeyVault` | commands of the page; DEC-020; C10 |
| `secret-management/run-keys.ts` | `RunKeys` | keys and key problem of a run |
| `key-vault/other-secrets.ts` | `OtherSecrets` | C12 |
| `ts/llm/errors/refused-api-key.ts` | proxy route, `BaseLLM` | the rule of C11 |
| `ts/llm/api/provider-client.ts` | native clients | one client per key and address |
| `node-https/node-certificate.ts`, `self-signed-certificate.ts`, `node-https-port.ts` | `node-https` | file and fingerprint; making the certificate; BL-2 |
| `api/rest/vault/key-vault-routes.ts`, `shared-vault-routes.ts` | routes | C13, C4 |
| `credential-proxy/provider-relays/runtime-auth-setting.ts` | `ProviderRelayAccess` | the four settings of C9 |
| `agent-execution/backends/codex/thread/codex-relay-provider.ts` | Codex launch | provider name, address and pass of one conversation |
| `agent-execution/backends/antigravity/backend/agy-relay-launch.ts` | Antigravity launch | settings argument and environment |
| `app-data-migrations/domain/keyring-index-writer.ts`, `server-setting-mover.ts`, `migrations/label-saved-keys/…` | migration | above |
| `ts/secrets/resolved-key.ts`, `key-problem.ts` | `ts/secrets` | shared types |
| `ts/secrets/{vault-access-key,shared-vault-messages,shared-vault-https,shared-vault-client,test-shared-vault}.ts` | `SharedVaultClient` | above; the last one: address and access key file of C8 |
| `web/stores/keyVaultStore.ts`, `web/services/keyVaultApi.ts` | page | state; C13 calls |
| `web/components/settings/vault/*`, `web/composables/settings/{useSettingsBar,useVaultEntry}.ts`, `settingsStyles.ts` | page | from the Product Team's design; `useVault.ts` there is a simulation and becomes the store |

## Applied Patterns

- Strategy already present (a relay route per provider, a launch per runtime): one entry more, for Antigravity.
- Ports for the migration, as the guideline asks.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility after the change | Replaced by |
| --- | --- | --- | --- |
| files of the table above | Add | above | |
| `secret-management/services/secret-management-service.ts` | Modify | authorize and delegate | encryption → `VaultEntries` |
| `secret-management/secret-vault-runtime.ts`, `secret-vault-source.ts` | Modify | always the own vault; creates the owners; reads the test address, which the real app data folder ignores with today's notice | test vault kinds go |
| `secret-management/persistence/secret-vault-repository.ts`, `secret-entry-repository.ts`; `ts/secrets/vault/secret-vault-store.ts` | Modify | save and remove in one transaction | |
| `secret-management/catalog/provider-credential-catalog.ts` | Modify | also says which IDs are keyrings | |
| `secret-management/provisioning/*`, `cli/import-local-environment-secrets.ts` | Modify | with an index: "Default" through `OwnKeyrings`; without: entries only | |
| `secret-management/test-vault/`, `cli/test-vault-cli.ts` | Remove | | `ts/secrets/test-shared-vault.ts` |
| `secret-management/resolution/runtime-provider-api-key-resolvers.ts`, `secret-management-provider-api-key-resolver.ts` | Modify | a run's resolver asks `RunKeys` and tells it of a refusal; media and metadata ask the service | |
| `agent-execution/backends/autobyteus/available-llm-construction.ts` | Modify | gives the resolver the run ID | |
| `ts/llm/base.ts` | Modify | tells the resolver when the provider refused the key | |
| `ts/llm/api/{openai-compatible,openai-responses,anthropic,gemini,mistral}-llm.ts` | Modify | client from `provider-client.ts` | own `clientPromise` |
| `ts/secrets/provider-api-key-resolver.ts` | Modify | a resolver may also give the key's address; environment default uses `test-shared-vault.ts` | |
| `ts/secrets/vault/{open-test-vault,test-vault-location,test-vault-provider-api-key-resolver}.ts`, `ts/secrets/test-vault-setting.ts` | Remove, Modify | setting name stays | `test-shared-vault.ts` |
| `ts/llm/api/qwen-llm.ts`, `ts/llm/qwen-provider-config.ts` | Modify | address from the resolver at the first call; default when none | `QWEN_BASE_URL` |
| `agent-tools/search/search-provisioning-service.ts` | Modify | chooses the service; key and serving config from `resolveKey` | key save → `OwnKeyrings` |
| `llm-management/llm-providers/services/llm-provider-service.ts`, `llm-management/services/gemini-configuration-service.ts`, `api/graphql/types/llm-provider.ts` | Modify | without built-in key saves and Qwen setup; with "new key for a custom provider" (test, then save) | C13 |
| `credential-proxy/credential-proxy-host.ts`, `provider-relays/provider-relay-access.ts`, `provider-relay-process-access.ts`, `provider-relay-proxy-routes.ts`, `provider-relays.ts` | Modify | setting decides; Antigravity → `gemini`; key from `RunKeys` for a run; a refused key noted: for status 400 and 401 the route reads the error text (decoded, at most 64 KB) and passes the same bytes on | |
| `runtime-management/codex/client/codex-app-server-client.ts` | Modify | `CodexAppServerRpcError` also holds the error's `data.type` | |
| `runtime-management/codex/client/codex-app-server-launch-config.ts` | Modify | process launch; the relay provider only for login tokens | API-key part → `codex-relay-provider.ts` |
| `agent-execution/backends/codex/thread/codex-thread-manager.ts`, `codex-missing-thread.ts` | Modify | provider name, address and pass are a field of the thread config beside `appServerConfig` and go with every start and resume, also in `reopenThread`; the three steps at `resumeRemoteThread` (Concrete Examples), so `reopenThread` keeps its own unsubscribe only before a start; another provider counts as a session that cannot be continued (DEC-039); after a refused key the conversation ends its runtime | |
| `agent-execution/backends/codex/thread/{codex-sign-in-failure,codex-thread,codex-thread-notification-handler}.ts` | Modify | the sign-in question only in a conversation with the sign-in; remembers the turn whose key was refused | |
| `credential-proxy/provider-relays/provider-relay-access.ts` (`prepareForRun`), `acp-session-launcher.ts` | Modify | a start refused for a key problem carries the text of `key-problem.ts` | |
| `runtime-management/claude/client/claude-sdk-spawn-environment.ts`, `claude-sdk-client.ts`, `agent-execution/backends/claude/session/claude-session-query-options.ts` | Modify | two forms: sign-in, relay | `auto` and `api-key` modes |
| `agent-execution/backends/acp/session/acp-session-launcher.ts`, Grok profile, `runtime-management/grok/grok-build-capability.ts` | Modify | relay when `routeFor` says so | `whenRelayed` |
| `agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.ts`, `stream/agy-stream-process.ts`, `runtime-management/antigravity-cli-capability.ts` | Modify | relay launch for runs and the model list | |
| `runtime-management/agent-runtimes/agent-runtime-sign-in-reader.ts`, strategies, `api/graphql/types/agent-runtimes.ts` | Modify | with API key the key decides "signed in"; `auth` of C9 | `RELAYED_RUNTIME_KINDS` |
| the files of "Where `key_problem` Travels" | Modify | carry `key_problem` | |
| `agent-execution/services/agent-run-resource-manager.ts`, `agent-run-manager.ts` | Modify | release the run's keys with its pass | |
| `api/security/node-access-gate.ts`, `node-route-permissions.ts`, `node-access/domain/client-identity.ts`, `node-access/domain/credential-verification.ts`, `compositions/node-access-composition.ts` | Modify | `vault_client`; admission exception; `/rest/vault` for the owner, `/rest/vault/shared` for `vault_client` | |
| `private-network/private-network-listener.ts` | Modify | finds its caller below the TLS socket | |
| `server-runtime.ts`, `standalone-application-host/start-standalone-application-host.ts` | Modify | file tools may not read the access key file of C8 and `node-certificate/` | `selectedTestVaultPaths` |
| `server-runtime.ts`, `compositions/build-studio-server.ts` | Modify | compose; install `NodeHttpsPort` after `installClientConnectionClose`, before listening | |
| `standalone-application-host/start-standalone-application-host.ts` | Modify | composes the same proxy for runs (not for integrations); on a relayed host none, as today | `providerRelayAccess: null` |
| `shutdown/client-connection-close.ts` | Keep | gets handed-over connections like others | |
| `credential-proxy/provider-relay-peer/*` | Keep | per call, DEC-038; a relayed Qwen call goes to the default address, as today (FU-004) | |
| `mcp-server-management/services/mcp-server-secret-fields.ts`, `mcp-config-service.ts`, `application-platform/configuration/*`, `credential-proxy/integration-connection-service.ts` | Keep; a save of one secret added where missing (MCP) | their rules | |
| `app-data-migrations/app-data-migration-registry.ts`, `released-migration-order.json` | Modify | one more at the end | |
| `web/pages/settings.vue` and the settings pages of REQ-021 | Modify | the Product Team's design | |
| `web/components/settings/{ProviderAPIKeyManager,WebSearchConfigurationCard}.vue`, `providerApiKey/` forms | Remove or move | | `components/settings/vault/` |
| `web/components/conversation/segments/TurnFailureSegment.vue`, `services/agentStreaming/handlers/turnFailureHandler.ts`, `types/segments.ts` | Modify | key problem on the card | |
| `test-support/test-vault/*`, `test-support/live-e2e/*`, `tests/setup/test-environment-isolation.ts`, live tests, `scripts/electron-launch/*`, `scripts/isolated-app/*`, `electron/server/{serverRuntimeEnv.ts,isolatedBaselineEnv.json}`, `build/scripts/isolatedLaunchMarker.ts`, root `package.json` | Modify, Remove | address instead of folder; no `--edit-test-vault`; no `pnpm test-vault` | C8 |
| `GLOSSARY.md`, `AGENTS.md`, `TESTING.md`, READMEs, `docs/design/node_access_model.md` (NA-3, NA-5, NA-7, NA-10, NA-11, words, scenarios from NAS-83), `docs/modules/{secret_management,credential_proxy,agent_runtimes,codex_integration,antigravity_cli_runtime,llm_management}.md`, `docs/{settings,applications}.md` | Modify | same change | |

Must not contain: routes no rules; `ts/secrets` no server code; `credential-proxy` no labels or index.

## Folder Boundary Check

| Folder | Depth | Clear | Risk | Reason |
| --- | --- | --- | --- | --- |
| `secret-management/{entries,keyrings,sharing}` | domain and persistence by owner | Yes | Low | one folder per owner |
| `key-vault` | the page's owners | Yes | Low | above its neighbours; nothing but routes and compositions imports it |
| `node-https` | transport | Yes | Low | separate from the gate |
| `ts/secrets` (five more files, no own folder) | client | Yes | Low | an own folder would depend on `ts/secrets` and be opened by its key resolver: a cycle the check refuses |

## Derived Layering

`routes -> KeyVault / SecretManagementService / RunKeys -> NodeKeyrings / VaultSharing -> OwnKeyrings / SharedVaultClient -> VaultEntries`.

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks kept: `None`

## Removal / Decommission Plan (Mandatory)

| Remove | Why | Replaced by |
| --- | --- | --- |
| test vault folder support, `pnpm test-vault`, `--edit-test-vault` and its launch marker contract | DEC-012 | test address (C8). Files on a person's computer are not deleted |
| `CLAUDE_AGENT_SDK_AUTH_MODE` and the API-key environment of Claude | one way for a key | C9 and the proxy |
| `QWEN_BASE_URL`, `VERTEX_AI_SEARCH_SERVING_CONFIG` | belong to the key | C1 |
| GraphQL `saveProviderApiKey`, `saveQwenConfiguration`, `qwenSetupStatus`, `saveGeminiAiStudio`, `saveGeminiVertexExpress`, the key part of the search configuration | one writer | C13 |
| `relay.use: "whenRelayed"`, `RELAYED_RUNTIME_KINDS` | second decision | `routeFor` |
| API-key part of the Codex process launch | one form | per conversation |
| `ApplicationConfigurationSection.description` | Dead: nothing reads it | – |
| texts "Settings → API Keys" | page renamed | list in `ui-ux-spec.md`, finding 4, and `docs/applications.md:244`, `docs/settings.md:828`, `agentRuntimesSettings.ts:55` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why considered | Decision | Instead |
| --- | --- | --- | --- |
| Read a fixed entry as "Default" when the index is missing | a failed migration | Rejected | named error, tried again |
| Keep reading the old settings | older `.env` files | Rejected | the migration moves them |
| Connect to a node without `https` | older nodes | Rejected | "not reachable, perhaps an older version" |
| Accept a test vault folder too | habit | Rejected | an address only |

## Concrete Examples / Shape Guidance

**Codex, one conversation** (proved by C-1):

```text
thread/start { modelProvider: "autobyteus_key_77e01b5a94c3",
  config: { "model_providers.autobyteus_key_77e01b5a94c3": { base_url: "http://127.0.0.1:<port>/relay/openai/v1",
            experimental_bearer_token: "<run pass>", wire_api: "responses" }, …the run's MCP config } }
```

The name holds the key's ID, so a conversation that belongs to another key can be told from this one. Codex looks at the name and the pass only when it loads the conversation. While another run keeps the app-server running, a conversation stays loaded, and a resume would silently keep the old route and the old pass (C-2). So, at the one place that resumes (`resumeRemoteThread`):

1. `thread/unsubscribe`, then `thread/resume`, for every Codex run. `notLoaded` is a good answer.
2. Codex refuses another name: "Cannot change this thread's model provider …" or the error data type `modelProviderNotConfigured` (`CodexAppServerRpcError` keeps only the message today; it also gets `data.type`). Both mean the session cannot be continued, and start the session renewal.
3. With the sign-in, the request names no provider, as today (a person may have set an own one in Codex). Codex then does not refuse, it keeps the key's route. So the answer's `modelProvider` is checked: with a key it must be the expected name, with the sign-in it must not start with `autobyteus_key_`. Otherwise: session renewal, before any turn.

The same key with a new value keeps its name and continues. On a relayed node the name stays `autobyteus_relay`, so today's conversations continue.

**Antigravity:** `agy --settings '{"modelProvider":"gemini"}' …` with `GOOGLE_GEMINI_BASE_URL=<relay>/…`, `GEMINI_API_KEY=<run pass>`, without `GOOGLE_API_KEY`.

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| A run's key | `runKeys.keyFor(runId, consumer)` in the proxy route | `resolveForUse` per call | the key would change while the run works |
| Client request | connect, check the fingerprint, then send on that connection | `https.request({ agent: false, createConnection })` | Node ignores the checked connection (H-1) |
| Gate | skip the network check only when the socket is the node's own TLS socket **and** the route is under `/rest/vault/shared` | trusting `x-forwarded-proto` for it | a header can be invented |

## Change / Refactor Sequence

Two steps for review (DEC-007), each working by itself:

1. **Keys.** `VaultEntries` out of the service; `OwnKeyrings`, migration, import; `KeyVault`, page API, `RunKeys`; settings moved; runtimes with API key (Codex, Claude, Grok, Antigravity) and the standalone host's proxy; key problem; web: Key Vault (API keys, Others), Agent Runtimes, narrow Settings, common layout. The live tests still use the test vault folder here: its opener (read-only or editable) builds the index from the folder's entries and the same settings with the migration's function; read-only keeps it in memory. This goes with the test vault in step 2.
2. **Sharing.** `node-https`; gate; `VaultSharing`; client; `NodeKeyrings` connected; tab Sharing; then tests and launcher to the address, and the test vault code removed last. The build and its own checks use made-up keys only, also for sharing and for the test setup that reads a vault address. **Putting real keys into a sharing node for live tests is not part of the build (SR-031, DEC-042):** it is a separate step, allowed by the founder on 2026-12-20, that the Solution Designer runs from step 1's commit when API/E2E asks for it; that commit can still read the present test vault. So step 1 is a commit of its own, named in the implementation handoff, and the old reader can be removed without waiting. Until that step is done, live checks with real keys on step 2 are open, not passed.

## Key Tradeoffs

- **Proxy instead of the environment** for API-key runtimes: every call goes through the node (local, about a millisecond), and no runtime holds a key. The standalone host starts the proxy too; DeepSeek Harness works there as a result.
- **A Codex conversation starts a fresh session after an account change,** even when both keys belong to one organization. Simple and safe; the agent finds the earlier conversation through the hand-over notice.
- **No push from the sharing node.** A change arrives within 60 s; no open connections.
- **`https` answers on the whole port** once the certificate exists. Every other route keeps its checks, so nothing new is open.

## Risks

| Risk | Handling |
| --- | --- |
| Antigravity with a tool call not proved (429); continuing one conversation after a change between sign-in and key not tried, also for Grok | API/E2E with a working key; a refusal to continue goes to the same session renewal |
| Docker's published port, certificate on Windows | first checks of step 2 |
| Overlap with autobyteus-219 | the Project Task Manager is told; the later merge adapts |
| Beta (REQ-022): the hold for the Grok 2.x fix of autobyteus-882 | lifted; the Project Task Manager, 2026-12-20: Grok checks passed, `v1.5.20-beta.4` shipped. The release guide's own checks still apply |
| A second `AUTOBYTEUS_…_AUTH` value in an environment overrides the page | as for every server setting today; the page shows the effective value |

## Design Walk (Mandatory)

| Walk | Result | What changed |
| --- | --- | --- |
| UC-001, index missing, vault locked | Fixed | state `KEY_INDEX_MISSING` |
| UC-002, 004 incl. same label, failed Qwen test, two changes at once | Pass | BL-3 |
| UC-003 running run, model change in a run, stopped run continued, key removed meanwhile | Fixed | `RunKeys` per run and not per client; Codex provider name; DEC-039 |
| Continue after "No key in use", native and through the proxy; on a connected node a moment after the key was chosen there | Fixed (AR-001) | no failed lookup kept; the client asks once more before it says "no key" |
| Continue after a refused key: new value, other key; native, Claude, Grok, Antigravity, Codex | Fixed (AR-001, 002) | `RunKeys` drops it; Codex restores the run |
| Refused key at Gemini, xAI and the others; Codex on a node without a sign-in | Fixed (AR-002) | `refused-api-key.ts`; no sign-in question with a key |
| Two Codex runs in one folder; one is stopped and continued with the same key, another key, or the other setting in both directions | Fixed (AR-010) | unsubscribe before every resume; the answer's provider checked |
| Codex or Grok starts without a key | Fixed (AR-002) | text of `key-problem.ts` |
| Key problem seen in a team member, and after the conversation is reopened | Fixed (AR-003) | every hop named |
| The sharing computer sleeps while a run starts, key held or not | Fixed (AR-007) | 5 s, then held key or reason |
| Qwen key and address change there, then a run starts here | Fixed (AR-006) | one read answer holds both |
| A desktop on its real data with the test setting; an agent reads the access key file; "Use" on a test instance | Fixed (AR-008) | C8 |
| Live tests after step 1 | Fixed (AR-009) | index built at opening |
| UC-003 on a connected node, then the shared key changes | Pass | `keyChoices` |
| UC-005 to 007, 010 incl. off from a local network, sharing and connected at once, wrong node | Fixed | C6 text; `KeyVault` decides both roles |
| UC-008, 009 outage, restart, refusal while a run works | Pass | the run keeps its key, the next one gets the reason |
| UC-013 server, `autobyteus-ts`, isolated instance | Pass | one client |
| UC-014, 015 four runtimes, no key | Fixed | C9; node pass for model lists |
| UC-016 update, failure, older build, import before the first start | Pass | |
| UC-017, 018 | Pass | peer handler unchanged |
| UC-019 each owner, refused value | Pass | |
| UC-020 | Pass | the Product Team's walk, rules 37 to 49 |
| A phone asks `/rest/vault`; a vault access key asks another route | Pass | permissions: owner only; `vault_client` only there |
| Overlap check | Pass | pass 3 found nothing new |
| Dependencies | Pass | each has a spine step; no back edge from `secret-management`; cycle check run on the planned imports (AR-004) |
| Change inventory | Pass | every removal has its replacement |

## Guidance For Implementation

- Reproduction to start from: none (feature). Probes: `probes/`, each ends by itself and uses temporary folders.
- Tests that must exist: the bytes on the wire hold no access key and no value, also when the fingerprint is wrong; a marker value in no log, event, answer, file or process environment; a run keeps its key over a model change and compaction; no connection stays open at close; the migration's failure cases; gate cases for `vault_client`; Continue after a key problem for each runtime (no key, then chosen; refused, then changed; refused, then another); the refusal rule with the recorded answers of F-41; a Codex run continued while another run keeps the app-server running: same key, other key, key to sign-in, sign-in to key, and new tools during the run (`reopenThread`); the 5 s limit with a computer that does not answer; the test setting on the real app data folder, and the two denied paths.
- The Product Team's texts are the texts. Their reference simulates data; behavior comes from C13.
- Server messages are English; the page words its own states.
