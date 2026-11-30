# Design Spec — Application configuration and secrets through the platform vault

## Solution And Approval Basis

- Current solution revision ID: `SR-002` (revises SR-001 for ARCH-REV-001 AR-001…AR-003 and note N-1)
- Approved requirements baseline: `requirements-doc.md` SR-001, approved by the Solution Designer within the direction (user informed), reference: the Solution Designer's message to the user of 2026-11-30 announcing SR-001
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task asks for architecture review, not the user's design approval)
- Design status: `Ready` (revised for ARCH-REV-001)
- Canonical investigation notes: `tickets/in-progress/application-configuration-vault/investigation-notes.md`
- Authorities read (2026-11-30): `references/architecture-design.md`, `references/design-principles.md`, `references/project-documents.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`; project `DESIGN.md` (rules 1-13, project-specific documents); `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2; `autobyteus-server-ts/docs/design/node_access_model.md` (route permissions); `GLOSSARY.md` (MCP Secrets section); `autobyteus-server-ts/docs/modules/{applications,application_engine,application_storage,secret_management}.md`; `autobyteus-web/docs/applications.md`; `docs/custom-application-development.md`
- Project design-principle conflicts or discrepancies: none found

## Current-State Read

- **Manifest.** `application.json` v5 is parsed strictly by the server (`application-bundles/utils/application-manifest.ts` l.429 rejects unknown top-level keys) and by the devkit (`application-root-validator.ts` l.107). Shared declaration parsing already lives in sdk-contracts for `agentTools` (`parseApplicationAgentToolDeclarations`, used by both, A-01).
- **Setup.** Studio's setup page (`ApplicationLaunchSetupPanel.vue`, 534 lines) loads the slot view over REST (`/applications/:id/execution-resource-configurations`, `api/rest/application-execution-resources.ts`), keeps drafts, and emits a gate state built by `applicationSetupGate.ts`. Slot overrides are stored per app in `platform.sqlite` (`application-launch-override-store.ts`, table created on first write).
- **Backend context.** Handler context capabilities are bridged worker→host as `invokeContextCapability` frames; `ApplicationEngineContextCapabilityHandler.handle(applicationId, input, client)` receives the host-owned `applicationId` (l.16-20). Typed errors cross the bridge with a `code` (engine client l.259-268; bridge client l.54-77).
- **Worker output.** The worker writes every protocol frame to `process.stdout` (`application-worker-entry.ts` l.35); the supervisor pipes the child's stdout and stderr into `logs/worker.stdout.log` / `worker.stderr.log` (`application-worker-supervisor.ts` l.66-72) while the client parses stdout (`application-engine-client.ts` l.44-46, non-JSON lines ignored l.186-191). Host→worker frames go on stdin and are not logged. The worker has no `uncaughtException` handler (grep: none in `src/application-engine/`).
- **Vault.** `SecretManagementService` authorizes each consumer through `ProviderCredentialCatalog.resolve`; MCP secrets are the precedent for app-owned references (`mcp.<uuid>`, reference stored by the owner, `McpServerSecretFields` the only writer, orphan removal logged value-free).
- **Package removal.** `ApplicationPackageCommandService.removeApplicationPackage` runs `catalogTransition.runPackageTransition({kind:"remove"})`; the transition service computes `removedApplicationIds` (`application-catalog-transition-plan.ts`) inside `commitAndRecover`. Per-app storage is kept (persisted-known, QUARANTINED). AFB-003 forbids package owners from depending on private application runtime.

No structural problem blocks the feature; it extends existing owners and adds one configuration owner.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: five workspace packages (sdk-contracts, backend-sdk, devkit, server, web); new manifest contract, new per-app table, new vault consumer, new worker capability, worker output redaction, new REST routes, new web section and gate input, package-removal hook; about 20 files added or changed (Final File Responsibility Mapping).
- Architectural risk: `High`
- Risk rationale: changes the manifest contract and backend SDK context (author-facing contracts), adds a security boundary (a new vault consumer and value-free APIs), changes the worker's process I/O (all output passes through a redactor), adds persisted data, and hooks package removal.
- Escalation trigger: if implementation finds that some worker→host output path bypasses `process.stdout.write`/`process.stderr.write` (beyond Node's native uncaught-exception printing, which this design handles), or that the catalog transition cannot report removed application IDs after commit, or a worker frame builder whose app-data member is not in the DS-003 member list, return a `Design Impact`.

## Architecture Investigation Evidence

| Source | Path / Reference | Observation | Design Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| A-01 Code | `autobyteus-application-sdk-contracts/src/application-agent-tools.ts`; `application-root-validator.ts` l.5,107,126; `application-manifest.ts` l.429,480 | Shared strict declaration parser in sdk-contracts, called by server and devkit | Configuration declaration parser and value validator live in sdk-contracts (one owner) | — |
| A-02 Code | `application-worker-entry.ts` l.35; `application-worker-supervisor.ts` l.66-72; `application-engine-client.ts` l.44-46, 186-191 | stdout is protocol + log; stdin not logged | Secret travels host→worker only; redaction at the worker's two output streams | — |
| A-03 Probe | prototype W9 (`prototype/application-configuration-contract.prototype.test.ts`), revised in SR-002 | With the SR-002 redactor (value-level redaction of frame app data written through the raw stdout write; text pass on every other stdout/stderr write; crash handler), a careless app's values are redacted in frames, `console.log`/`console.error`, direct and Buffer writes and crash output | `WorkerOutputRedactor` design | Measured |
| A-13 Review + Probe | ARCH-REV-001 MP-001 (reviewer's `node -e` with the SR-001 algorithm); prototype W10 (SR-002) | SR-001's text replacement over serialized frames breaks JSON when a secret matches a number, literal or key (`{"id":<redacted-secret>}`), and the host drops such lines silently (`application-engine-client.ts` l.186-191), so the request hangs. With SR-002's value-level frame redaction, secrets `1234` and `2` leave every frame valid and routable: ids `1234`/`12345`, `jsonrpc:"2.0"`, numbers, `capability`/`operation` unchanged; string values and keys redacted | Frame redaction at the value level, protocol members never redacted (AR-001) | Measured, 10/10 |
| A-14 Code | `application-platform-state-store.ts` l.145, 159, 176, 187; `application-storage-lifecycle-service.ts` l.61-66, 102-103 | `withDatabase`/`withTransaction` prepare platform state through `requireApplicationBundle`, which throws for an app no longer in the catalog; `withExistingDatabase`/`withExistingTransaction` open by storage layout without the catalog | DS-004 uses the `withExisting…` methods (AR-003) | Read (reviewer-verified) |
| A-04 Probe | `/tmp` probe (recorded in investigation notes R-02) | Node's default uncaught-exception printing bypasses the patched `stderr.write` (1 occurrence); with an `uncaughtException` handler printing via `console.error`, 0 | Worker installs crash handlers that print through the redactor and exit 1 | Measured |
| A-05 Probe | prototype W1-W8 with real `SecretManagementService`, real vault bootstrap, real SQLite | Contract walks pass: declare, first visit, save, refusals, read, resolve, rotate, clear, update, remove, re-import, vault-closed removal | Data contract below | Measured, 9/9 pass |
| A-06 Code | `application-engine-client.ts` l.259-268; `application-worker-host-bridge-client.ts` l.54-77 | Typed error code passthrough exists for stream-subscribe errors | `ApplicationConfigurationError` codes cross the same way | — |
| A-07 Code | `application-catalog-transition-service.ts` l.79-118, 120-133 | `runPackageTransitionExclusive` knows `mutation.kind`; `commitAndRecover` builds the plan with `removedApplicationIds` | Removal hook in the transition owner, after commit, for `kind: "remove"` | — |
| A-08 Code | `api/security/node-route-permissions.ts` (`routeAccessFor`) | Unlisted REST paths are open to owners and phones, as the execution-resource routes are | New routes need no node-access change (same class as setup routes) | — |
| A-09 Code | `create-application-orchestration-services.ts` l.154-213; `application-engine-launcher.ts` l.31-43 | Launcher constructs the capability handler from injected deps; launch configuration built in the services factory | Configuration service built there and injected | — |
| A-10 Code | Studio: `server-runtime.ts` l.162 (vault initialized) before `buildStudioServer` l.200, which builds the runtime at `build-studio-server.ts` l.135 (file 503 lines); standalone: `start-standalone-application-host.ts` l.165 before l.319 (citation corrected in SR-002, ARCH-REV-001) | Both hosts initialize the vault runtime before building the application runtime | Vault provider supplied in `build-application-platform-runtime.ts`, not in each host | — |
| A-11 Code | `ApplicationLaunchSetupPanel.vue` l.257-268, 294, 530; empty state at "configurationViews.length === 0" | Panel owns its fetch helper and gate; already 534 lines | New section in its own component and composable; fetch helper moved out so the panel does not grow | — |

## Intended Change

Add an application configuration capability: a manifest declaration (`configurationFields`), a host-owned configuration service with a per-app value table and a new vault consumer for secret fields, a value-free Studio REST API and setup-page section that feeds the entry gate, a backend context API (`context.configuration.read()` / `resolveSecret(key)`) over the existing worker bridge, exact-value redaction of everything the worker writes, and secret removal on package removal.

## Change Scope (Mandatory)

- In scope: UC-001…UC-006. Areas: sdk-contracts (manifest, configuration contract, handler context), backend-sdk exports, devkit validator, server manifest parsing and bundle model, new `application-platform/configuration/`, secret-management consumer and catalog, application-engine protocol/capability handler/worker context/worker entry, catalog transition removal hook, platform runtime wiring and REST contract, REST routes, web setup section/composable/gate, localization, docs, a test-fixture application.
- Derived consumers: `ApplicationBundle` model (bundle domain) gains `configurationFields`; readers: `ApplicationConfigurationService` only. GraphQL `Application` type: unchanged (decision: the setup panel reads declarations from the configuration view; catalog cards keep summarizing slots only). Devkit validator: accepts and validates the new key. `ApplicationLaunchSetupGateState`: gains configuration input (decision below).
- Deliberately left alone: execution-resource slots and their store/REST; provider/MCP/integration secrets; standalone host REST and UI (FU-002); app page isolation (FU-001); GraphQL schema; manifest version number.
- Follow-ups: FU-001, FU-002, FU-003, FU-004.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger / Contract | Existing Evidence | Change | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | Contract | REQ-001, REQ-002 / AC-001 | `application.json` at import/discovery and `autobyteus-app validate` | A-01 | Optional `configurationFields`, shared strict parser | DS-005 |
| BEH-002 | User | REQ-003, REQ-004 / AC-002, AC-004 | Setup page load, save, Enter | A-11; investigation F-05 | Configuration section + gate input | DS-001 |
| BEH-003 | User | REQ-005 / AC-003 | Secret Replace/Remove | F-02, F-03 | Write-only secret, value-free state | DS-001 |
| BEH-004 | System | REQ-006, REQ-007, REQ-010 / AC-005 | Backend handler/hook calls `context.configuration` | A-06, A-09 | New capability `configuration` | DS-002 |
| BEH-005 | System | REQ-008 / AC-006, AC-007 | Any worker output | A-02, A-03, A-04 | `WorkerOutputRedactor` + crash handlers | DS-003 |
| BEH-006 | Operational | REQ-009, REQ-010 / AC-008 | Package Remove | A-07 | Secret removal after commit | DS-004 |
| BEH-007 | Contract | REQ-002, REQ-005 / AC-001, AC-007 | Pack/import | F-09 | No values in packages; no secret default | DS-005 |
| BEH-008 | Operational | REQ-011 / AC-009 | Standalone start | A-10, F-10 | Same service; no REST/UI; defaults and Not set | DS-002 |

## Relevant Supplemental Task Artifacts

| Artifact | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `prototype/application-configuration-contract.prototype.test.ts` | Contract prototype (DESIGN.md rule 13) | AC-001…AC-008 | Validates the data contract and redaction against real dependencies; implementation may lift its walks into tests | Evidence, not product code |
| Task context `framework-task-proposal-app-configuration.md` | Origin | All | Input | Superseded by requirements |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No`
- Structural triggers that fire:
  - **Data contract** (new manifest key, table, vault consumer, worker messages, REST payloads): contract designed and validated first (below, A-05).
  - **Capability-area reuse**: persistence → `ApplicationPlatformStateStore` pattern; vault → `SecretManagementService` + catalog; bridge → context-capability protocol; typed bridge errors → existing code passthrough; declaration parsing → sdk-contracts like `agentTools`. Only the configuration owner, its store and its vault-reference owner are new.
  - **Several kinds or forms**: six field kinds (one validator, one place); two hosts (Studio: REST + UI; standalone: backend API only, same service, no gate) — both traced; backend entry forms (query, command, route, GraphQL, WebSocket, event, artifact, tool, lifecycle hooks) all receive the same context from one factory (`application-handler-context-factory.ts`).
  - **Hidden dependency**: the configuration service reaches the vault through a provider `() => getSecretVaultRuntime().requireService()` supplied once in `build-application-platform-runtime.ts` (as `McpServerSecretFields` does). Conditions hold: both hosts initialize the vault runtime before building the application runtime (A-10), so nothing uses it earlier; `requireService()` throws when the vault runtime is not initialized (loud); the vault runtime depends on nothing in the application platform (no cycle). A provider, not the service instance, because the test-vault/app-vault source is chosen at startup and the MCP precedent resolves per call.
  - **Backward dependency**: package removal (package owner) needs a runtime effect (secret removal). Not routed through the package owner (AFB-003): the transition owner, which already drives the removal sequence, calls the configuration service after commit (Principle 9: an owner above both drives the sequence).
  - **Responsibility overload**: `ApplicationLaunchSetupPanel.vue` (534 lines) and `build-studio-server.ts` (503) are over 500 lines: neither grows (section in own files; fetch helper moved out; no Studio composition change).
  - **Empty indirection** check on `ApplicationConfigurationSecrets`: not empty — it owns reference allocation (`app-config.<uuid>`), save-then-reference ordering with compensation, orphan removal policy and value-free error mapping, and is the only code that touches this consumer (as `McpServerSecretFields`).
- Deliberate deviations: none.
- Root cause classification: `No Design Issue Found`
- Refactor needed now: `No` (the small fetch-helper move keeps the panel from growing; it is not a refactor of behavior)
- Evidence: A-01, A-06, A-07, A-09.
- Design response: extend existing owners; add one owner group under `application-platform/configuration/`.
- Intentional deferrals: FU-001 (page isolation), FU-002 (standalone entry).

## Terminology

Added to `GLOSSARY.md` (new section "Application Configuration") in this change:
- **Configuration field**: one declared setting of an application (`configurationFields[]` in `application.json`), identified by its `key`.
- **Secret field** (application configuration): a configuration field of kind `secret`; its value lives only in the vault. Distinct from the MCP section's **Secret field (`field`)**, which names which value of an MCP server is meant; the glossary entry says so.
- **Configuration value**: the saved value of a non-secret field (or its declared default when none is saved).
- **Secret state** (application configuration): `SET`, `NOT_SET`, `UNAVAILABLE`. Distinct from `McpSecretState` and from vault health.
- **Secret reference** (existing glossary term, widened, not a new word; ARCH-REV-001 AR-002): what an owner stores in place of a secret value, its `vaultSecretId`: `mcp.<uuid>` in `mcps.json`, or `app-config.<uuid>` in the `vault_secret_id` column of an application's configuration row. The `GLOSSARY.md` entry (l.286) is widened in this change; no "configuration reference" term is introduced.
- **Redaction marker**: `<redacted-secret>` (the existing `REDACTED_SECRET_VALUE` text).

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths in this scope: none (new capability).
- Compatibility wrappers kept: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; the author-facing parts also in `docs/custom-application-development.md` and sdk-contracts types.
- Shown to the user: in the Solution Designer's result message for this round (leads with the contract). No contract decision needs the user.

| Record / Message | Where / Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Field declaration | `application.json` `configurationFields[]` (package → server, devkit) | `key` | Identifier, `^[A-Za-z][A-Za-z0-9_]{0,63}$`, unique | Author | Parser, service, UI, backend |
| | | `label` | Display name | Author | UI |
| | | `description?` | Help text | Author | UI |
| | | `kind` | `text` \| `number` \| `boolean` \| `choice` \| `multiChoice` \| `secret` | Author | Validator, UI, service |
| | | `required?` (default false) | Entry blocked without a valid value / set secret | Author | Service readiness |
| | | `default?` (not for `secret`) | Effective value when none saved; must pass validation | Author | Service, UI |
| | | `maxLength?`, `pattern?` (text) | Validation; `pattern` is a full-match regex | Author | Validator |
| | | `min?`, `max?`, `integer?` (number) | Validation | Author | Validator |
| | | `options` (choice, multiChoice; non-empty, unique values) `{value,label}` | Allowed values | Author | Validator, UI |
| Configuration row | per-app `platform.sqlite` table `__autobyteus_application_configuration_values` | `field_key` (PK) | Field key | Service via store | Service |
| | | `value_json` | JSON of a non-secret value; NULL for a secret row | Service | Service |
| | | `vault_secret_id` | `app-config.<uuid>`; NULL for a value row | Service | Service (status, resolve, removal) |
| | | `updated_at` | ISO time of the save | Service | Diagnostics only — dropped: no reader. **Decision: omit** (Principle 17) |
| Vault entry | `secret_entries` (application database) | `secret_id` = `app-config.<uuid>` | Encrypted secret value | `ApplicationConfigurationSecrets` | Same (resolve, status) |
| Vault consumer | server-internal | `{ kind: "applicationConfiguration", vaultSecretId }` | Authorizes only `app-config.<uuid>` IDs | — | Catalog |
| Configuration view (REST GET/PUT response) | server → Studio web | `fields[]: { field: <declaration>, state }` | Declarations plus state | Service | Section component |
| | | `state` (value field): `{ kind:"VALUE", source:"SAVED"\|"DEFAULT"\|"NONE", value, issue }` | Effective value and its validity (`issue`: `{code:"INVALID_VALUE", message}` or null) | Service | Section |
| | | `state` (secret field): `{ kind:"SECRET", secretState:"SET"\|"NOT_SET"\|"UNAVAILABLE" }` | Value-free state | Service | Section |
| | | `readiness: { status:"READY"\|"INCOMPLETE", issues:[{fieldKey, code, message}] }` | Codes: `REQUIRED_MISSING`, `INVALID_VALUE`, `SECRET_NOT_SET`, `SECRET_UNAVAILABLE` | Service | Gate |
| Save request (REST PUT body) | Studio web → server | `changes[]`: `{key, action:"SET_VALUE", value}` \| `{key, action:"SET_SECRET", secret}` \| `{key, action:"CLEAR"}` | One save; `CLEAR` removes the saved value (default reappears) or the secret | Section | Service |
| Backend snapshot (`read()`) | host → worker → app code | `values: Record<key, value \| null>` (non-secret fields; null = no valid value) | Effective values | Service | App backend |
| | | `secrets: Record<key, "SET"\|"NOT_SET"\|"UNAVAILABLE">` | Secret state per secret field | Service | App backend |
| Resolve (`resolveSecret(key)`) | worker→host request `{key}`; host→worker result `{value}` on stdin only | `value` | Plain secret; wrapped in `ApplicationSecret` in the worker | Service | Worker context → app code |
| Configuration error | host → worker (bridge `error.code`) | `code`: `NOT_DECLARED` \| `NOT_SET` \| `VAULT_UNAVAILABLE` | Value-free failure | Service | App backend (`ApplicationConfigurationError`) |
| Worker→host frame | worker stdout (protocol + `worker.stdout.log`) | app-data member vs protocol members | App data is redacted by value; protocol members never (list in Bounded Local Spines) | Worker frame builders via `WorkerOutputRedactor.writeFrame` | Host engine client; log readers |
| `ApplicationSecret` (SDK type) | app code | `reveal(): string`; `toString`/`toJSON`/inspect → `<redacted-secret>` | Explicit unwrap only | Worker | App backend |

- Identities and relationships: a field is identified by (application ID, key). The application ID is always the host's (route parameter in Studio, the engine's own in the bridge), never from the worker's input. A row refers to at most one vault entry (`vault_secret_id`); each vault entry is referenced by exactly one row of one application. A new reference is allocated per saved secret value.
- Invariants and lifecycle:
  - A row has exactly one of `value_json` / `vault_secret_id` (CHECK constraint).
  - Field rows: absent → `SET_VALUE`/`SET_SECRET` creates → later save replaces (a replaced secret's old entry is removed after the row commits) → `CLEAR` deletes (and removes its entry).
  - Package removal: for each removed application, every entry referenced by a secret row is removed, then all secret rows are deleted; value rows stay. A failed entry removal leaves an unreferenced (unreachable) entry, logged value-free.
  - A row whose key is no longer declared, or whose kind no longer matches (a value row for a now-secret field or the reverse), is ignored by reads, cannot be resolved, and is replaced by the next save of that key.
  - Defaults are never stored; they come from the current declaration.
- Examples:

```json
// application.json (Lead Radar)
"configurationFields": [
  { "key": "disclosureName", "label": "Your name", "kind": "text", "required": true, "maxLength": 80 },
  { "key": "draftTone", "label": "Draft tone", "kind": "choice", "default": "friendly",
    "options": [{ "value": "friendly", "label": "Friendly" }, { "value": "direct", "label": "Direct" }] },
  { "key": "platforms", "label": "Platforms to search", "kind": "multiChoice", "default": ["reddit"],
    "options": [{ "value": "reddit", "label": "Reddit" }, { "value": "hackernews", "label": "Hacker News" }] },
  { "key": "maxLeads", "label": "Maximum leads", "kind": "number", "integer": true, "min": 1, "max": 50, "default": 10 },
  { "key": "tavilyApiKey", "label": "Tavily API key", "description": "Optional. Used by the search tool only.", "kind": "secret" }
]
```

```text
platform.sqlite  __autobyteus_application_configuration_values
field_key        | value_json             | vault_secret_id
disclosureName   | "Ryan"                 | NULL
platforms        | ["reddit","hackernews"]| NULL
tavilyApiKey     | NULL                   | app-config.3f0c…-…
```

```json
// GET /rest/applications/lead-radar/configuration (first visit)
{ "fields": [
    { "field": { "key": "disclosureName", "label": "Your name", "kind": "text", "required": true, "maxLength": 80 },
      "state": { "kind": "VALUE", "source": "NONE", "value": null, "issue": null } },
    { "field": { "key": "maxLeads", "…": "…" }, "state": { "kind": "VALUE", "source": "DEFAULT", "value": 10, "issue": null } },
    { "field": { "key": "tavilyApiKey", "…": "…" }, "state": { "kind": "SECRET", "secretState": "NOT_SET" } } ],
  "readiness": { "status": "INCOMPLETE", "issues": [ { "fieldKey": "disclosureName", "code": "REQUIRED_MISSING", "message": "Your name is required." } ] } }
```

```json
// PUT body
{ "changes": [ { "key": "disclosureName", "action": "SET_VALUE", "value": "Ryan" },
               { "key": "tavilyApiKey", "action": "SET_SECRET", "secret": "tvly-…" } ] }
```

```ts
// backend
const { values, secrets } = await context.configuration.read();
if (secrets.tavilyApiKey === "SET") {
  const key = await context.configuration.resolveSecret("tavilyApiKey");
  const response = await fetch("https://api.tavily.com/search", { headers: { Authorization: `Bearer ${key.reveal()}` }, … });
}
```

### Data Contract Validation

| Scenario | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 | Parse Lead Radar fields; refuse secret default, duplicate key, empty options, bad default, unknown kind, bad key | declaration | — | Yes (W1) |
| SCN-002 | First visit: defaults, REQUIRED_MISSING for required texts, optional secret does not block | declarations, rows | — | Yes (W2) |
| SCN-002 | Save: invalid number / plain value for secret / undeclared key refused before any write | declarations | — | Yes (W3) |
| SCN-003 | Save secret: vault entry first, then row in one transaction; view, platform.sqlite and app DB bytes contain no value | declarations, rows | vault entry, rows | Yes (W3) |
| SCN-005 | Backend read: values + secret state; resolve exact value; NOT_DECLARED for non-secret/unknown key; another app NOT_SET | rows, vault | — | Yes (W4) |
| SCN-004 | Rotate: old entry removed; Clear: NOT_SET; resolve NOT_SET | rows, vault | rows, vault | Yes (W5) |
| SCN-007 | Update: removed option → INVALID_VALUE blocks, backend gets null; dropped secret field → NOT_DECLARED | new declarations, rows | — | Yes (W6) |
| SCN-008 | Remove package → entries and secret rows gone, value rows kept; re-import → NOT_SET | rows, vault | vault, rows | Yes (W7) |
| SCN-008 alt | Vault closed: view UNAVAILABLE; removal completes, entry unreachable | rows | rows | Yes (W8) |
| SCN-006 | Careless app returns/prints value: frames, console, Buffer writes, crash output redacted (exact + JSON-escaped) | — | — | Yes (W9, SR-002) |
| SCN-003/006 | Digits-only (`1234`) and one-character (`2`) secrets: frames stay valid JSON and routable; numbers, ids, `jsonrpc`, routing params untouched; strings and keys redacted | — | — | Yes (W10, SR-002; AR-001) |

- Checks run: the prototype ran with the real `SecretVaultBootstrap`/`SecretVaultRepository`/`SecretManagementService` on a fresh test-owned SQLite vault, real `node:sqlite`, and a real Node child process: `env -i … pnpm -C autobyteus-server-ts exec vitest run tests/prototype-acv --no-watch` (file copied in for the run, removed after) → 9/9 pass. Uncaught-exception probe → default printing leaks, handler printing redacts (A-04). Values were dummies.
- Contract changes the validation caused: `updated_at` dropped (no reader); JSON-escaped form in the text pass (W9 uses a secret with `"` and `\`); crash handlers added (A-04); SR-002: frames redacted at the value level with protocol members exempt, after ARCH-REV-001 MP-001 showed text replacement can break frames (A-13, W10). Prototype re-run: 10/10 pass.

## Persisted Data / State Transition Decision

- Stored subject: new table in each app's `platform.sqlite`; new vault entries. Volume: a few rows per application.
- Change: new table (created on first write, like `__autobyteus_resource_configurations`); new secret ID family.
- Decision: `Not Affected` for existing data — no existing record changes shape or meaning; the table and entries are new. Data Migration Guideline §2: (1) need: none; (2) availability: an app without the table behaves as "nothing saved"; (3)-(6) no source shapes; (7) cost: none at startup; (8) references: `vault_secret_id` → vault entry, validated by the catalog pattern and per-call status; (9) evidence: prototype W1-W8, implementation tests; (10) precedent: MCP secrets (autobyteus-244) reference pattern.

## Data-Flow Spine Inventory

| Spine | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-002, BEH-003 | Studio user saves on the setup page | View with readiness; gate opens/closes | `ApplicationConfigurationService` | Configure before entry |
| DS-002 | Primary | BEH-004, BEH-008 | App handler calls `context.configuration` | Snapshot / `ApplicationSecret` in app code | `ApplicationConfigurationService` (host) | Backend use |
| DS-003 | Bounded local | BEH-005 | A protocol frame from a worker frame builder, or any other worker write to stdout/stderr | A valid frame with redacted app data, or redacted text, in the pipe/log | `WorkerOutputRedactor` | Keep values out of everything outbound without breaking the protocol |
| DS-004 | Primary | BEH-006 | Package Remove | Secrets of removed apps gone | `ApplicationCatalogTransitionService` (sequence), `ApplicationConfigurationService` (effect) | Uninstall |
| DS-005 | Primary | BEH-001, BEH-007 | Import/discovery or `autobyteus-app validate` | Bundle with parsed `configurationFields` or quarantine/validation error | Manifest parser (server), validator (devkit), shared parser (contracts) | Contract enforcement |

## Primary Execution Spine(s)

- DS-001: `Setup section (web) -> REST /applications/:id/configuration -> ApplicationConfigurationService -> (declarations: ApplicationBundleService) + ApplicationConfigurationValueStore + ApplicationConfigurationSecrets -> SecretManagementService -> view -> gate (applicationSetupGate)`
- DS-002: `App handler -> context.configuration (worker context factory) -> host bridge client (invokeContextCapability) -> ApplicationEngineContextCapabilityHandler -> ApplicationConfigurationService -> ApplicationConfigurationSecrets -> SecretManagementService.resolveForUse -> result on stdin -> WorkerOutputRedactor.remember(value) -> ApplicationSecret to app code`
- DS-004: `Settings Remove -> ApplicationPackageCommandService.removeApplicationPackage -> ApplicationCatalogTransitionService (commitAndRecover returns plan.removedApplicationIds; step runs beside finalizeAfterCommit, l.119) -> ApplicationConfigurationService.removeSecretsOfRemovedApplications -> store.listSecretReferencesOfExisting / deleteSecretRowsOfExisting (ApplicationPlatformStateStore.withExistingDatabase / withExistingTransaction, A-14) -> ApplicationConfigurationSecrets.remove`. The removed applications are no longer in the catalog, so the catalog-checking `withDatabase`/`withTransaction` must not be used here; an application without a `platform.sqlite` has nothing to remove.
- DS-005: `ApplicationBundleService/FileApplicationBundleProvider -> parseApplicationManifest -> parseApplicationConfigurationFields (contracts) -> ApplicationBundle.configurationFields` and `autobyteus-app validate -> application-root-validator -> parseApplicationConfigurationFields`

## Spine Narratives (Mandatory)

| Spine | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The section loads the view; the user edits drafts; Save sends one PUT of changes; the service validates every change against the current declaration, saves new secrets to the vault first, writes all rows in one transaction, removes replaced/cleared entries, and returns the new view; the section reports readiness, dirty and saving state to the panel's gate. | configuration field, value, secret state, readiness | `ApplicationConfigurationService` | value store, secrets owner, shared validator |
| DS-002 | App code calls `read()` or `resolveSecret(key)`; the worker sends a context-capability request with only the key; the host handler calls the service with its own application ID; the service checks the declaration and resolves just in time; the value returns on stdin; the worker records it in the redactor, then hands app code an `ApplicationSecret`. | snapshot, secret | `ApplicationConfigurationService` | secrets owner, redactor, error mapping |
| DS-003 | The redactor owns the worker's stdout. Protocol frames: each frame builder hands the redactor the frame with its app-data member marked; the redactor redacts that member at the value level (every string value and object key, after `toJSON`; numbers, booleans and null untouched), leaves the protocol members alone, serializes and writes through the raw stdout write, so a frame is always valid JSON whatever the secret. Every other write (console, the app's direct writes, stderr, crash output) goes through the patched `process.stdout.write`/`process.stderr.write` and gets the text pass (exact and JSON-escaped forms). Crash handlers print through the text pass and exit 1. | frame, output chunk | `WorkerOutputRedactor` | — |
| DS-004 | After the remove transition commits, the transition service passes the removed application IDs to the configuration service, which removes each referenced vault entry and deletes secret rows; failures are logged value-free and do not fail the removal. | removed application | transition (sequence) / configuration (effect) | — |
| DS-005 | Server and devkit both call the shared parser; an invalid declaration quarantines the app (server) or fails validation (devkit) with the field named. | declaration | shared parser | — |

## Spine Actors / Main-Line Nodes

`ApplicationConfigurationSection` (web), `useApplicationConfiguration` (web), REST route, `ApplicationConfigurationService`, `ApplicationConfigurationValueStore`, `ApplicationConfigurationSecrets`, `SecretManagementService`, worker `context.configuration`, `ApplicationEngineContextCapabilityHandler`, `WorkerOutputRedactor`, `ApplicationCatalogTransitionService`, `parseApplicationConfigurationFields`.

## Ownership Map

- `ApplicationConfigurationService` (server): the one owner of an application's configuration: declarations lookup, view and readiness, save validation and ordering, backend snapshot and resolution, removal of removed applications' secrets. Governing owner of DS-001, DS-002, DS-004 effect.
- `ApplicationConfigurationValueStore`: rows in `platform.sqlite` (read all, transactional apply, delete secret rows). No validation.
- `ApplicationConfigurationSecrets`: the only code using the `applicationConfiguration` consumer: allocate references, save, status → `SET`/`NOT_SET`/`UNAVAILABLE`, resolve, remove with value-free warnings.
- `parseApplicationConfigurationFields` / `validateApplicationConfigurationValue` (sdk-contracts): the one definition of declaration and value validity (server, devkit and web use it; the server's result is authoritative).
- `WorkerOutputRedactor` (worker): remembered values for the worker's lifetime; the whole stdout path (frames by value, other writes by text) and the stderr text pass; crash handlers. Created once by the worker entry (the worker's composition root) before anything writes; the entry passes `writeFrame` to the frame builders (its own `respondSuccess`/`respondError`/notification publisher and `ApplicationWorkerHostBridgeClient`), and passes `Pick<WorkerOutputRedactor, "remember">` through `ApplicationBackendHost`'s constructor to `ApplicationHandlerContextFactory` (ARCH-REV-001 N-1). No module singleton.
- `ApplicationCatalogTransitionService`: unchanged ownership of the transition sequence; adds one post-commit step for `remove`.
- Web `useApplicationConfiguration`: view, drafts, dirty/saving state, save/reset calls; holds a typed secret only in the draft until save/cancel. `ApplicationConfigurationSection`: rendering. `applicationSetupGate`: combined gate decision.

## Thin Entry Facades / Public Wrappers

| Facade | Owner Behind It | Why | Must Not Own |
| --- | --- | --- | --- |
| REST `application-configuration.ts` routes | `ApplicationConfigurationService` | Transport | Validation, vault calls |
| Worker `context.configuration` | Host service via bridge | SDK surface | Caching values; declaring validity |

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By | Notes |
| --- | --- | --- | --- |
| Panel-local `readErrorMessage`/`fetchJson` in `ApplicationLaunchSetupPanel.vue` l.257-268 | Needed by two owners now | `utils/application/applicationRestClient.ts` | Move, not behavior change; keeps the over-limit panel from growing |

No dead code found in the touched files by reading; implementation confirms with the type checks.

## Return Or Event Spine(s)

- Resolve result: `ApplicationConfigurationService -> capability handler -> engine client writes {id,result} to worker stdin -> bridge client -> context.configuration`. Errors: `ApplicationConfigurationError{code}` → engine client includes `code` (extend the existing passthrough at l.259-268 to this error type) → bridge client maps to `ApplicationConfigurationError`.

## Bounded Local / Internal Spines

- `WorkerOutputRedactor` (parent: worker process), two local spines with one owner:
  - frames: `frame builder -> redactor.writeFrame(envelope, appData) -> redact appData by value (JSON.stringify replacer: string values and object keys; nothing when no value is remembered) -> JSON line -> raw stdout write (no text pass)`;
  - other output: `console / app / crash handler -> patched process.stdout.write or process.stderr.write -> to string (utf8 for Buffer) -> replace each remembered value and its JSON-escaped form -> original write`.
  - Frame members (closed set, from `protocol.ts` and the worker's frame builders). App data (redacted): `result`; `error.message`; notification `params.topic` and `params.payload`; context-capability request `params.input`; WebSocket action `params.frame` and `params.reason`. Protocol (never redacted): `jsonrpc`, `id`, `method`, `error.code`, `error.recoverable`, `params.capability`, `params.operation`, `params.action`, `params.sessionId`, `params.code`, `params.publishedAt`. A new frame shape names its app-data member when it is added.
  - Why it matters: one choke point for everything outbound, and a frame stays parseable and routable whatever the secret (A-13).

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Shared validator | DS-001, DS-005 | Service, devkit, web | Value and declaration validity | One definition | Divergent rules per host |
| Value-free error mapping | DS-001, DS-002 | Secrets owner | Vault errors → states/codes without values | Security | Leaks via messages |
| Localized host strings | DS-001 | Section | en / zh-CN chrome | UX | — |

## Ownership Boundaries

- The service is the only entry to configuration for REST, bridge and removal; callers never touch the store or the secrets owner.
- The secrets owner is the only user of the `applicationConfiguration` vault consumer.
- The worker never receives a declaration-level authority: it sends a key; the host decides.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Thin |
| --- | --- | --- | --- | --- |
| `ApplicationConfigurationService` | store, secrets owner, bundle declarations | REST route, capability handler, catalog transition | Route or handler calling the store or `SecretManagementService` directly | Add a service method |
| `ApplicationConfigurationSecrets` | `SecretManagementService` for this consumer | Service only | Service calling `SecretManagementService` with the consumer itself | — |

## Dependency Rules

- REST (`api/rest`) → `ApplicationConfigurationRestContract` (a `Pick` of the service in `application-platform-runtime-contracts.ts`), per AFB-001.
- Engine capability handler → service (`Pick<…, "readForBackend" | "resolveSecretForBackend">`), injected via `ApplicationEngineLauncher` deps from `create-application-orchestration-services.ts`.
- Catalog transition → service (`Pick<…, "removeSecretsOfRemovedApplications">`), injected in `build-application-platform-runtime.ts`.
- Service → `ApplicationBundleService` (declarations), `ApplicationConfigurationValueStore`, `ApplicationConfigurationSecrets`.
- Secrets → `() => SecretManagementService` provider (the one lookup; conditions in Task Design Health).
- Worker: the entry creates the redactor; the bridge client and the entry's builders receive `writeFrame`; the context factory receives `remember` through `ApplicationBackendHost` (constructor arguments, no module singleton; N-1).
- The removal step reaches `platform.sqlite` only through `ApplicationPlatformStateStore.withExistingDatabase`/`withExistingTransaction` (A-14).
- Package owners never depend on the configuration service (AFB-003). sdk-contracts depends on nothing new. Web depends on sdk-contracts types and the REST API only (AFB-002).
- Collaborators are passed by constructor from the composition (`build-application-platform-runtime.ts` / `create-application-orchestration-services.ts`).

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `GET /rest/applications/:applicationId/configuration` | one app's configuration | View | applicationId | 404 when the app is not in the catalog |
| `PUT /rest/applications/:applicationId/configuration` | same | Apply changes, return view | applicationId + field keys | 400 with field issues; messages never contain values |
| `service.getView(applicationId)` / `saveChanges(applicationId, changes)` | same | as above | | |
| `service.readForBackend(applicationId)` / `resolveSecretForBackend(applicationId, key)` | same | Backend snapshot / one secret | host application ID + key | |
| `service.removeSecretsOfRemovedApplications(applicationIds)` | removed apps | Uninstall effect | application IDs from the transition plan | Never throws for vault failures |
| Worker capability `{capability:"configuration", operation:"read"\|"resolveSecret", input}` | — | Bridge | `input: null` / `{key}` | |
| `context.configuration.read()` / `.resolveSecret(key)` | app's own configuration | SDK | key | |

Each adds a real boundary (transport, process boundary or vault consumer); none only forwards.

## Interface Boundary Check

| Interface | Singular | Explicit Identity | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| REST GET/PUT | Yes | Yes | Low | — |
| Worker capability | Yes | Yes (host ID) | Low | — |
| `removeSecretsOfRemovedApplications` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural | Same Everywhere | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Declared setting | configuration field (`configurationFields`) | Yes | Yes (glossary entry added) | Low: "launch configuration" already means slot setup; always say "application configuration" or "configuration field" for this feature | Glossary note distinguishes them |
| Secret state | `SET`/`NOT_SET`/`UNAVAILABLE` | Yes | Yes, distinct from `McpSecretState` (`CONFIGURED`/`MISSING`) by subject | Medium | Glossary note |
| Vault ID family | `app-config.<uuid>` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| Per-app host settings storage | `ApplicationPlatformStateStore` | Reuse | Same `platform.sqlite` |
| Secret custody | `SecretManagementService` + catalog | Extend | New consumer only |
| Backend access | Context-capability bridge | Extend | New capability |
| Typed bridge errors | Engine client / bridge client code passthrough | Extend | One more error type |
| Declaration parsing | sdk-contracts shared parser (agentTools) | Extend (new file) | Server + devkit |
| Redacting value type | autobyteus-ts `SecretValue` | Not reused | sdk-contracts must not depend on autobyteus-ts; `ApplicationSecret` is an interface implemented by the worker with the same marker |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spines | Decision |
| --- | --- | --- | --- |
| sdk-contracts | declaration/value types and validation, REST view/change types, backend context types, error codes | DS-001, 002, 005 | Extend |
| server `application-platform/configuration/` | service, store, secrets owner | DS-001, 002, 004 | Create New |
| server `secret-management` | consumer kind + catalog rule | DS-001, 002 | Extend |
| server `application-engine` | protocol, handler, worker context, redactor, crash handlers, error passthrough | DS-002, 003 | Extend |
| server `application-orchestration` | removal step | DS-004 | Extend |
| server `application-bundles` | parse + model | DS-005 | Extend |
| server `api/rest` + runtime contracts | routes | DS-001 | Extend |
| web `components/applications/setup`, `composables`, `utils/application` | section, state, gate | DS-001 | Extend |
| devkit validation | parse | DS-005 | Extend |

## Draft File Responsibility Mapping / Reusable Owned Structures / Tightness

The shared structures are the sdk-contracts types (declaration union by kind, view state union by `kind`, change union by `action`). Each is a discriminated union, not an optional-field base (Principle 11: no base type with fields for every kind). Field validation exists once (`validateApplicationConfigurationValue`). The view carries the declaration once (no copy of label/options in the state).

| Structure | One Meaning Per Field | Redundant Removed | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `ApplicationConfigurationFieldDeclaration` | Yes | Yes | Low | Union per kind |
| `ApplicationConfigurationFieldState` | Yes | Yes (`updated_at` dropped) | Low | — |
| `ApplicationConfigurationSnapshot` | Yes | Yes | Low | values vs secrets maps |

## Final File Responsibility Mapping

| File | Area | Concern |
| --- | --- | --- |
| `autobyteus-application-sdk-contracts/src/application-configuration.ts` (new) | contracts | Declaration/state/change/snapshot types, `parseApplicationConfigurationFields`, `validateApplicationConfigurationValue`, `ApplicationSecret`, `ApplicationConfiguration` context type, `ApplicationConfigurationError` + codes, `APPLICATION_CONFIGURATION_REDACTION_MARKER` |
| `…/sdk-contracts/src/manifests.ts` | contracts | `configurationFields?` on `ApplicationManifest` |
| `…/sdk-contracts/src/index.ts` | contracts | export; `ApplicationHandlerContext.configuration` |
| `autobyteus-application-backend-sdk/src/index.ts` | backend SDK | export the new types and `ApplicationConfigurationError` |
| `autobyteus-application-devkit/src/validation/application-root-validator.ts` | devkit | allow key; call shared parser |
| `autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts` | bundles | allow key; call shared parser (file stays < 500) |
| `autobyteus-server-ts/src/application-bundles/domain/models.ts` | bundles | `configurationFields` on the bundle model |
| `autobyteus-server-ts/src/application-platform/configuration/application-configuration-service.ts` (new) | platform | The owner |
| `…/configuration/application-configuration-value-store.ts` (new) | platform | Table I/O via `ApplicationPlatformStateStore` |
| `…/configuration/application-configuration-secrets.ts` (new) | platform | Vault use for this consumer |
| `autobyteus-server-ts/src/secret-management/domain/secret-id.ts`, `catalog/provider-credential-catalog.ts` | vault | Consumer + `app-config.<uuid>` rule (not in `isKnownSecretId`) |
| `autobyteus-server-ts/src/application-engine/runtime/protocol.ts` | engine | `configuration` capability input types |
| `…/application-engine/services/application-engine-context-capability-handler.ts`, `application-engine-launcher.ts` | engine | Route to service; inject |
| `…/application-engine/runtime/application-engine-client.ts`, `worker/application-worker-host-bridge-client.ts` | engine | Error code passthrough/mapping |
| `…/application-engine/worker/application-handler-context-factory.ts` | engine | `context.configuration` |
| `…/application-engine/worker/application-worker-output-redactor.ts` (new) | engine | Redaction + crash handlers install |
| `…/application-engine/worker/application-worker-secret.ts` (new) | engine | `ApplicationSecret` implementation |
| `…/application-engine/worker/application-worker-entry.ts` | engine | Create and install the redactor first; frame builders write through `redactor.writeFrame`; pass `remember` into `ApplicationBackendHost` |
| `…/application-engine/worker/application-backend-host.ts` | engine | Accept `Pick<WorkerOutputRedactor, "remember">` and pass it to the context factory |
| `…/application-engine/worker/application-worker-host-bridge-client.ts` (also listed for errors) | engine | Its requests mark `params.input` / WebSocket `frame`/`reason` as app data via `writeFrame` |
| `…/application-orchestration/services/application-catalog-transition-service.ts` | orchestration | Post-commit removal step for `remove` |
| `…/application-platform/runtime/create-application-orchestration-services.ts`, `build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts` | platform runtime | Construct + inject; REST contract |
| `autobyteus-server-ts/src/api/rest/application-configuration.ts` (new), `api/rest/index.ts` | REST | Routes |
| `autobyteus-web/utils/application/applicationRestClient.ts` (new) | web | Moved fetch helper |
| `autobyteus-web/composables/useApplicationConfiguration.ts` (new) | web | View/draft/save state |
| `autobyteus-web/components/applications/setup/ApplicationConfigurationSection.vue` (new), `ApplicationConfigurationFieldInput.vue` (new) | web | Rendering |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue` | web | Mount section; show section when there are no slots; feed gate; no net growth |
| `autobyteus-web/utils/application/applicationSetupGate.ts` | web | Configuration input |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | web | Strings |
| Test fixture application (server tests fixtures) | tests | Declares every kind; query/tool/notification/WebSocket/console paths for AC-006 |
| Docs: `docs/custom-application-development.md`, server `docs/modules/{applications,application_engine,secret_management}.md`, `autobyteus-web/docs/applications.md`, SDK READMEs, `GLOSSARY.md` | docs | REQ-012 |

## Applied Patterns

- Repository-style store over `ApplicationPlatformStateStore` (as the launch override store).
- Owned vault-reference pattern (as `McpServerSecretFields`).

## Target Subsystem / Folder / File Mapping

New folder `autobyteus-server-ts/src/application-platform/configuration/` beside `launch-configuration/`: application configuration is host-managed per-application setup, the same depth as launch configuration; service, store and secrets owner are three files of one feature (a sub-folder per layer would over-split three files). Must not contain REST or worker code.

## Folder Boundary Check

| Path | Depth | Clear | Risk | Note |
| --- | --- | --- | --- | --- |
| `application-platform/configuration/` | Mixed Justified (service + its store + its vault owner) | Yes | Low | Mirrors `launch-configuration/` holding its own helpers |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| App ID on the bridge | Handler uses its own `applicationId` (`handle(applicationId, input)`) | Worker passes `applicationId` in `input` | Isolation (REQ-007) |
| Secret to the worker | Host→worker result on stdin; worker remembers the value, then wraps | Injecting values into worker env/start args or `storage` | Env/args could leak to child processes and logs |
| Save ordering | vault entry → rows in one transaction → remove replaced entries | rows first, then vault | A crash leaves at most an unreferenced entry, never a row pointing at nothing new |
| Web secret draft | component-local ref cleared after save/cancel; PUT body only | Pinia store / localStorage | Devtools/persistence exposure |
| Redaction | Frames: value-level redaction of the app-data member, written raw; everything else: text pass on both patched stream `write`s; crash handlers | (a) Text replacement over serialized frames (SR-001): `{"id":<redacted-secret>}` with secret `1234` is invalid JSON and the request hangs (A-13). (b) Redacting only frames: console and stderr leak (A-03, A-04) | Both safety and protocol integrity |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Bump `manifestVersion` to "6" | New manifest capability | Rejected | Optional key under v5; an older server rejecting it is the clean cut DESIGN.md rule 9 accepts; bumping would force every existing package to change for nothing |
| Bump backend definition contract to "8" | New context member | Rejected | Additive context member; same release |
| Deterministic secret IDs per (app, field) | Simpler lookup | Rejected | A failed removal would resurrect the old secret on re-import (REQ-009); references avoid it |

## Derived Layering

N/A.

## Change / Refactor Sequence

1. sdk-contracts: types, parser, validator, error, handler context; backend-sdk exports. Build.
2. Server bundles + devkit validator use the parser.
3. Vault consumer + catalog rule (+ catalog unit tests).
4. Configuration store, secrets owner, service (+ integration tests lifted from prototype W1-W8).
5. Engine: protocol, handler, error passthrough, worker context, secret type, redactor and crash handlers in worker entry (+ worker-level test with real child process, from W9).
6. Catalog transition removal step; platform runtime wiring; REST contract and routes.
7. Web: REST client move, composable, section, field input, gate, panel mount, i18n (+ component/gate tests).
8. Test fixture app; Studio E2E (AC-002…AC-009) with a unique dummy secret and byte search of payloads, logs, run memory and data dir.
9. Docs and glossary.

## Key Tradeoffs

- Redaction covers exact values (and JSON-escaped) only; transformed copies are a stated non-goal. Accepted: it closes the realistic accidental paths with one choke point.
- The worker keeps resolved values in memory for redaction for its lifetime; it already held them, and nothing is persisted.
- UI-only entry gate (as today); the backend handles missing values with typed errors.

## Risks

- A very short secret (`2`, `1234`) over-redacts matching text in app-data strings, keys and non-frame output, which changes that text. It never breaks a frame: protocol members are not redacted and numbers, booleans and null are not touched (A-13, W10). Documented for authors. A secret that app code converts to a number is a transformed copy and is not redacted (non-goal).
- `pattern` regexes from authors run on the server and web: compile in the parser; keep `maxLength` checks before `pattern` (ReDoS risk bounded by the author's own app on the user's machine).
- Vault read-only (test vault): saves fail `SECRET_VAULT_READ_ONLY` → surfaced value-free.

## Guidance For Implementation

- Reproduction to start from: `prototype/application-configuration-contract.prototype.test.ts` (walks W1-W9; copy to `autobyteus-server-ts/tests/…` only as real tests of the real code).
- Never put a secret into error messages, logs, notifications, worker env/args, Pinia state or the REST view. Use `SecretValue` on the server side between REST and the vault.
- Tests use dummy values only (QR-003).
- Both typechecks (TESTING.md) since sdk-contracts and web change; DESIGN.md rule 12: no new gate reads another package's output beyond the existing `prepare:shared`.
