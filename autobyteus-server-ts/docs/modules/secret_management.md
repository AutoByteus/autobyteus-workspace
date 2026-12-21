# Secret Management

## Scope

The TypeScript server stores bounded provider, search, media, metadata, and
managed Claude credentials, and MCP server secrets, in an encrypted vault inside
the same SQLite application database used by the rest of the server. Product
callers identify an authorized semantic consumer; they do not read environment
aliases, database paths, encryption keys, or ciphertext records directly.

Each node owns one database. It can read a trusted node's keyrings over
HTTPS instead of using its own; it does not mount another database. Other
secrets, including custom providers, remain local. See [Sharing and connection](#sharing-and-connection).

## One Database And One Derived Key

A running application's data folder (`--data-dir`, else the app root) is its only
physical database selector (autobyteus-623): the database is
`<data folder>/db/<name>.db`, `<name>` by `APP_ENV` (`development`, `test`,
otherwise `production`). No `DATABASE_URL` is read as an input, inherited or in
the data folder's `.env`. `AppConfig` derives that SQLite file URL once and
canonicalizes it against `AppConfig.getAppRootDir()`. Migrations, Prisma
clients, vault bootstrap, tests, and runtime diagnostics use that canonical
identity.

The standalone importer is intentionally separate: every invocation requires
`--database-url file:/absolute/path/to/application.db`. That explicit absolute
SQLite URL is its sole target authority and is canonicalized by the same
`ApplicationDatabaseLocation` owner. The importer never initializes AppConfig
or infers a target from `.env`, `.env.test`, parent `DATABASE_URL`, its source
file, or the working directory.

Normal Prisma migrations add two secret-owned tables to the selected
application database:

- `secret_entries` contains authenticated ciphertext records keyed by stable
  `SecretId`;
- `secret_encryption_metadata` binds the database vault to its encryption
  domain, format version, and root-key verifier.

The 32-byte root key remains outside SQLite at the deterministic sibling path:

```text
/absolute/path/application.db
/absolute/path/application.db.secret.key
```

There is no `SECRET_STORE_DATABASE_URL`, `SECRET_STORE_KEY_PATH`, Store JSON,
backend kind, access mode or Store target name. Different environments choose different physical application databases through
their own data folders, and tests may select the read-only test vault through
`AUTOBYTEUS_TEST_VAULT`.

On POSIX systems, newly created vault directories and the key file are limited
to the owner (`0700` and `0600`, where supported). A database and its derived
key are an inseparable backup, restore, move, and deletion pair.

## Startup And Vault Health

Startup follows one ordered lifecycle:

1. derive the database location from the data folder and canonicalize it;
2. run ordinary application migrations;
3. initialize `repository_prisma` for that exact URL without enabling WAL;
4. open or verify the local database/key pair; `selectSecretVaultSource`
   can additionally fix a test sharing target for keyrings;
5. run registered app-data migrations, including the bounded secretless V1
   staging and final readable-identity reset described below;
6. expose runtime APIs with value-free vault health.

First initialization is interruption-safe and transactionally excludes
concurrent initializers. If an interruption leaves only a valid secure 32-byte
key and the selected database has no secret metadata or entries, the next
startup may complete initialization. An established restart verifies the pair
without rewriting the key, metadata, database, or SQLite sidecars.

Vault health is one of `READY`, `LOCKED`, `UNAVAILABLE`, `CORRUPT`, or
`INCOMPATIBLE`. Missing, unsafe, mismatched, malformed, or unsupported
established components fail closed. An unreachable sharing node is a separate
connection state, not a local database failure. Owner status views do not
return stored credentials.

## Encryption And Assurance

The vault uses AES-256-GCM with an independent random nonce and authentication
tag for every record. HKDF-SHA-256 derives verifier and per-entry keys from the
external root key, the random encryption-domain identity, and stable secret
identity. The root key is not embedded in SQLite and is not used directly as an
entry encryption key.

The assurance level is `LOCAL_HARDENED`, not process isolation. It is limited
to local encrypted-vault custody, database/key file-root denial, and value-free
owner views, errors, and logs. A vault grant deliberately authorizes reading
keys. Issue one only to a node trusted with the values. A process with both
database and root key, or a host administrator, is outside this guarantee.
JavaScript memory is not guaranteed to be erased. Runtime proxy passes are
sensitive even though they are not provider credentials.

## Labelled keys and runs

`VaultEntries` owns encrypted records. `OwnKeyrings` serializes changes and
writes the encrypted `vault.keyrings` index and affected entry together.
The first key for a purpose is in use automatically. Later additions need
**Use**. Removing the selected key clears the selection. Labels must be
unique within a keyring. The Settings owner manages these through
`/rest/vault/keyrings`; returned summaries omit the values and storage IDs.

At upgrade, `20261220_label_saved_keys` indexes existing keys as **Default**
and in use without replacing their encrypted values. Qwen's base URL and
Vertex Search's serving configuration move with their keys. A missing index
after a failed conversion is an error, not an empty vault. Check the migration
status, correct the failure and restart to retry. An import before the index
exists is labelled on startup. A later import targets the original fixed
entry, not an arbitrary selection.

`NodeKeyrings` resolves the current source. `RunKeys` holds the first lookup
per run and keyring in memory. A new selection does not switch an active
run. Stop releases the binding; failed lookups and refused keys are not
retained. A key problem accompanies the affected run's failure and replay;
correct the selection and continue. A good lookup clears that problem.

## Sharing and connection

Sharing is off by default. A grant covers every keyring, including any test-only keys. Use a separate test node. Owners manage it at `/rest/vault/sharing` and
connect or disconnect at `/rest/vault/connection`. A grant authorizes the
two [shared reads](../design/node_access_model.md#shared-key-reads) for all
keyrings. The client stores its connection and per-keyring choices in the
encrypted `vault.connection` entry, not the fetched values. Choosing the
sharing node's current key clears the local override. A missing choice does
not silently switch to another key or to the client's own vault.

`SharedVaultClient` refreshes on demand after 60 seconds. Refusal drops cached
credentials. If there is no answer, an already held key can remain usable
for up to 24 hours since confirmation; retries are spaced by 30 seconds.
Restart clears memory, so a cold client needs the sharing node. **Check
again** requests an immediate check. Revocation is not a remote wipe or
a way to stop a run that already obtained a key.

Owners change individual local secrets through `/rest/vault/others`.
`OtherSecrets` delegates to application configuration, MCP or integration
services. The owner validates the replacement and preserves sibling fields.
A successful MCP save invalidates that gateway instance, possibly interrupting
an in-flight call. Next use connects with the new secret without rediscovery.
An active native run retains its own instance. A stored Claude login token is
display-only; custom keys are managed with their provider.

## Runtime Ownership And Provider Lifecycle

- `SecretManagementService` owns value-free status, save/replace, idempotent
  removal, authorized just-in-time resolution, and atomic importer batches.
- `SecretVaultRepository` coordinates cross-model persistence through
  separate `SecretEntry` and `SecretEncryptionMetadata` `BaseRepository`
  owners. It alone opens implicit transactions with the reviewed initialization
  (`2s` wait/`10s` timeout) and mutation/compensation (`2s` wait/`5s` timeout)
  settings. Callers do not receive raw Prisma clients or transaction delegates.
- `SecretCatalog` maps semantic consumer identities to stable `SecretId`
  records and rejects unknown or mismatched consumers before vault access.
- **MCP server secrets** use the consumer kind `mcpServer` with the vault
  secret ID itself (`{ kind: "mcpServer", vaultSecretId }`). The catalog accepts
  only `mcp.<uuid>` IDs for it; any other ID is refused (and an MCP state reads
  it as `MISSING`). Each new value gets a new ID; `mcps.json` holds the
  reference, so the owner (server) and field are kept there, not in the vault
  record. `McpServerSecretFields` is the only MCP code that saves, removes or
  reads the state of these entries, and `SecretManagementMcpSecretResolver`
  (installed at startup by `installRuntimeMcpSecretResolver`) the only one that
  resolves them, when a managed MCP server connects. An `mcp.*` ID is not a
  fixed ID: `isKnownSecretId` (batch import) does not accept
  it. See [MCP Server Management](mcp_server_management.md#secret-values).
- **Application configuration secrets** use the consumer kind `applicationConfiguration`
  (`{ kind: "applicationConfiguration", vaultSecretId }`). The catalog accepts only `app-config.<uuid>` IDs for it. Each saved
  secret value gets a new ID; the `vault_secret_id` column of the application's configuration row in its `platform.sqlite` holds the
  reference. `ApplicationConfigurationSecrets` is the only code that saves, removes, reads the state of or resolves these entries
  (the vault is looked up per call, as for MCP secrets). Resolution happens only when an application backend calls
  `context.configuration.resolveSecret`; the value reaches the worker over stdin and is redacted in everything the worker writes. An
  `app-config.*` ID is not a fixed ID: `isKnownSecretId` does not accept it. Package removal removes the entries of the
  removed applications. See [Applications](applications.md#application-configuration).
- **Integration tokens** use the consumer kind `integration`
  (`{ kind: "integration", integrationId: "github" }`), bound to the fixed ID
  `integration.github.token`. Only `IntegrationConnectionService` saves or
  removes it (after GitHub accepts the token). Two owners resolve it, each at the
  moment of use: the credential proxy, per forwarded call, and the GitHub client
  of package and skill sources (`readNodeGitHubToken`), only when GitHub answers
  "not visible" to a request without a token (a private repository). The ID is
  not in `isKnownSecretId`: it is not a provider credential for batch import. See [Credential Proxy](credential_proxy.md).
- **Provider relay credentials** use the consumer
  `{ kind: "providerRelay", relayId, relayCredentialKind }`. API keys are bound to
  the provider's own entry (`deepseek` → `provider.deepseek.api-key`, `anthropic`
  → `provider.anthropic.api-key`, `openai`, `xai` → `provider.grok.api-key`,
  `gemini` → the AI Studio key, `kimi`, `glm`, `qwen`, `mistral`, `minimax`); the
  one login token is `provider.anthropic.login-token` (autobyteus-581 C9). The proxy supplies
  the credential on the upstream request; the CLI sees a pass instead.
  The DeepSeek key's value-free status is DeepSeek Harness's "signed
  in" on the Agent Runtimes page. See [Credential Proxy](credential_proxy.md#provider-relays)
  and [DeepSeek Harness Runtime](deepseek_harness_runtime.md).
- **The Claude login token** (`provider.anthropic.login-token`) is a token from
  `claude setup-token`, stored once by the relay node's owner with the explicit
  import (`pnpm secrets:import`, source line `CLAUDE_CODE_OAUTH_TOKEN=…`), never in
  the plain-text settings. It is used only for relayed calls whose relay credential
  kind is `loginToken`, and only while the node's
  `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` is `true`.
- Provider clients use a `ProviderApiKeyResolver`. The server supplies its own
  and disables the library's environment default. A standalone test script
  can use the [test sharing node](#test-vault).
- Keyring management is independent of model catalog availability. Custom
  provider replacement checks the proposed key before it overwrites the
  previous local entry.

Custom OpenAI-compatible provider metadata remains in
`<app-data-dir>/llm/custom-llm-providers.json` version 3 and contains only
non-secret provider metadata. Its readable provider ID is deterministically
derived from the normalized name and is the vault consumer identity. Create
rolls metadata back if credential storage or source seeding fails; a rejected
create leaves no readable-ID secret. The create command's successful discovery
result seeds only that provider's in-process source. Delete removes the
credential and metadata before removing that exact source; neither operation
performs a global catalog refresh.

The removed remote AutoByteus provider has no binding. A vault row it left
behind is never resolved by any consumer and stays inert; local `.env` import
skips its former alias.

## Gemini Setup And Metadata

Gemini configuration keeps three independent options. Saving a credential does
not activate a mode, clear another option, or create fallback priority. The
single explicit `GEMINI_SETUP_MODE` selects exactly one construction strategy:

- AI Studio: `{ apiKey }`;
- Vertex Express: `{ vertexai: true, apiKey }`;
- Vertex Project: `{ vertexai: true, project, location }`, with no API-key
  lookup.

Speech model/voice availability is separate from catalog presence and credential
status. Additional voice-ID synthesis and per-turn dialogue styles use only the
configured Gemini mode; they do not query a different mode's voice catalog,
switch credentials or fall back after rejection. The speech adapter exposes
fixed failure categories and safe HTTP status rather than raw provider
messages/bodies/causes. A prior successful Vertex Express generation proves
that specific route/key/time, not all voices, languages or future entitlement.

Real-provider preflight checks setup/scenario readiness, not paid generation.
Live validation requires explicit supported import into an isolated test-owned
SQLite vault and bounded execution authorization; do not provision or mutate the
production vault merely to test speech. Review, docs sync and deterministic
post-integration checks do not authorize another paid request or private-source
read after the authorized calls have been consumed.

Gemini catalog metadata has a separate provenance contract:

- AI Studio is live-capable. It uses only the exact AI Studio metadata consumer
  and the Gemini Developer API models endpoint. A matching live record is
  `LIVE`; missing/unavailable input, failure, timeout, or no matching record
  keeps curated data as `CURATED_FALLBACK`.
- Vertex Express and Vertex Project are `CURATED_ONLY`. They perform no Gemini
  metadata credential lookup and no metadata HTTP request. A Vertex Express key
  is never sent to the AI Studio endpoint.

Metadata provenance never changes SDK construction mode and curated data must
not be described as live provider metadata.

## Claude Agent SDK Authentication

The default is Claude's own sign-in. Choosing **API key** uses the Anthropic
key in use via the proxy, not an ambient key. Explicit legacy API-key mode
migrates to `AUTOBYTEUS_CLAUDE_AUTH=api-key`; legacy auto and CLI modes use
sign-in. Peer login-token routes are separate. See [Agent Runtimes](agent_runtimes.md#runtime-authentication).

## Legacy Sources, Custom-Provider Reset, And Explicit Import

Runtime startup never imports, copies, scrubs, deletes, or rewrites credentials
from `.env`, `.env.test`, ambient aliases, or another checkout. Legacy
credential aliases are non-authoritative. Users reconfigure through Settings or
explicitly run the importer, then decide whether to rotate and remove plaintext
sources themselves.

The only bounded startup custom-provider transition owns the canonical
`<app-data-dir>/llm/custom-llm-providers.json` file and runs after Prisma and
vault initialization, before normal provider consumers:

- `CustomProviderV1AppDataMigration` strips supported inline V1 credential
  values and atomically stages valid records as secretless V2 metadata. It does
  not call vault status, resolve, save, batch-create, removal, or compensation;
- the final readable-identity migration treats V2 names as transient mapping
  input, attempts only the allowlisted structured selector prefixes, and
  atomically publishes strict empty V3 after those attempts;
- no legacy provider record, Base URL, or credential value is transferred to a
  readable provider. Users recreate providers through **New Provider** with
  name, Base URL, and a new key;
- only after empty V3 is durable does cleanup attempt removal of each trusted
  old UUID consumer. Removal never resolves a value, is independent of whether
  a selector mapping could be derived, and failure produces a sanitized warning
  plus a possible unreachable orphan rather than a fallback;
- invalid, unsafe, non-derivable, or colliding legacy data still resets to
  empty V3 without a mapping. Individual unsafe/unwritable selector targets
  stay stale for manual reselection;
- server startup requires the readable migration itself to finish as
  `SUCCEEDED` or `SUCCEEDED_WITH_WARNINGS`. A missing, failed, or recent
  `RUNNING` result blocks provider/runtime/bootstrap/listen until the ordinary
  runner can retry;
- no backup, quarantine copy, runtime V1/V2 reader, UUID alias, automatic
  `.env` import, secret transfer, or alternate source is created.

After that one-time boundary, normal runtime reads and writes only strict V3
metadata and newly supplied readable-ID vault consumers. Migration status and
logs remain value-free.

From the workspace root, preview an explicitly selected owner-private source
against an explicitly identified SQLite application database:

```bash
pnpm secrets:import -- \
  --source /absolute/path/to/source-file \
  --database-url file:/absolute/path/to/application.db \
  --dry-run
```

Review the value-free canonical target and plan, then rerun without `--dry-run`;
add `--overwrite` only when replacing configured records intentionally.
Execution requires the TTY confirmation shown by the command and writes one
atomic batch to exactly the validated database. `secrets:import` imports into
an application database only. There is no
`--target`, implicit current application target, key argument, backend,
profile, or access-mode option.

The importer is an explicit operator command, never a startup, UI, API, MCP,
or test-runner fallback, and nothing runs it automatically. Tests and isolated
instances do not import keys: they select the test vault. The rules:

- `--source` must be an explicit absolute path;
- `--database-url` must appear exactly once and identify an absolute SQLite
  `file:` URL; empty, duplicate, relative, non-SQLite, malformed, or
  non-canonicalizable targets fail before target access;
- the raw URL is converted once to immutable `ApplicationDatabaseLocation` and
  that exact typed target flows through preview, display, confirmation,
  migration/bootstrap, and execution;
- no repository/parent search occurs and `.env`, `.env.test`, parent
  `DATABASE_URL`, assignment-file `DATABASE_URL`, AppConfig, and current working
  directory cannot select or override the target;
- the adjacent root-key path is derived from the canonical DB path and cannot be
  supplied separately;
- the source must pass regular-file, owner/privacy, size, encoding, symlink, and
  race checks and is never modified;
- recognized current aliases are selected before parsing; empty recognized
  assignments are absent and unrecognized content is ignored without reporting
  its value;
- dry-run uses `SecretVaultInspectionService` in read-only/query-only mode and
  does not create, migrate, bootstrap, repair, write, or change permissions;
- preview reports only canonical target identity/state, `SecretId`, observed
  status, planned action, and counts;
- a missing/pre-feature/complete-empty target is
  `INITIALIZATION_REQUIRED`; a complete verified vault is `READY`; unsafe,
  incomplete, mismatched, incompatible, or unreadable targets are closed with
  `UNAVAILABLE/BLOCKED`;
- execution revalidates the confirmed canonical location, re-evaluates state
  immediately before its atomic write, and never replaces a configured entry
  without explicit `--overwrite`;
- Qwen maps only `DASHSCOPE_API_KEY` to `provider.qwen.api-key`.

## Backend E2E Runtime

`autobyteus-server-ts/.env.test` is the sole committed backend-E2E launch
template. It is fixed, non-secret, and immutable during execution. Production
code and actual server processes never discover or parse it.

One test-only bootstrap validates the template, canonicalizes its test database
against the server root, and materializes/reconciles only fixed launch settings
into an ignored test data directory's ordinary `.env`. The unchanged built
server then reads that normal runtime `.env` through `--data-dir`. Mutable
Settings values, including Gemini selection/project/location, are changed only
through normal Settings/API behavior and are preserved in the ignored runtime
`.env` across persistent test restarts.

Useful commands from the workspace root are:

```bash
pnpm dev
pnpm test:e2e
pnpm test:e2e:real:preflight
pnpm test:e2e:real
```

`pnpm dev` owns persistent repository-local development state below
`.autobyteus/development/server-data/`; deterministic and real-provider E2E
remain test-owned and use separate ignored test roots. Development credentials
are configured through Settings or the explicit importer target. Stop the
development stack before removing `.autobyteus/development/` to reset only
development state.

Real-provider runs do not import keys into the test database: with
`AUTOBYTEUS_TEST_VAULT` set, `pnpm test:e2e:real` starts its server with the
test sharing node as its key source. Deterministic runs use their own data.

## Test Vault

Set `AUTOBYTEUS_TEST_VAULT` to the designated test node's HTTPS address.
The caller needs an owner-only `~/.autobyteus-test/vault-access-key` file;
see [Test vault](../../../TESTING.md#test-vault) for permissions, private
homes and live gates. Only the sharing node edits the shared keys. Test
servers cannot switch the source or change its selection. Invalid addresses
or grants are not a reason to fall back. The real desktop data directory
ignores this selector. There is no test database directory or edit flag to
configure. Never copy a grant or provider key into evidence.

## Deployment, Reset, And Recovery

Direct server, Electron, Docker, and single-Pod deployment use the same
application-database/vault lifecycle. Docker keeps the unchanged topology: the
application DB and derived root key persist together in the existing server-data
volume; there is no new service, volume, or secret-store mount.

Electron's **Reset Server Data** action is destructive. It deletes the entire
application data directory, including both the application database and its
derived root key. Back up both files together before a reset when recovery is
required. Never preserve or restore only one established component while
expecting the vault to reopen.

For a consistent backup, quiesce writes and capture the database plus its
`.secret.key` sibling as one coordinated pair. Restore both together at their
corresponding canonical paths. A lost or mismatched established component
intentionally leaves the vault closed; silent regeneration or partial recovery
is not attempted.

## Database Dependency Boundary

The workspace resolves unpatched published `repository_prisma@1.0.9` with
Prisma/`@prisma/client` 5.22.0. It is the active lifecycle,
model-repository, and implicit-transaction boundary for normal token and secret
runtime persistence. Server composition initializes it after schema migrations,
then shutdown drains token persistence, closes/zeroizes the vault, and closes
the shared client. The standalone importer performs the same explicit
initialize/use/finally-shutdown lifecycle for only its immutable CLI target;
dry-run remains inspection-only.

The dependency remains import-safe, query logging stays default-off, and this
adoption does not enable WAL or change schema, migrations, stored rows,
encryption/key bytes, database identity, or Docker topology. Bounded app-data
migrations keep their explicit raw clients, and importer preview keeps the
read-only `SecretVaultInspectionService`.

## Related Documentation

- [LLM Management](./llm_management.md)
- [Agent Execution](./agent_execution.md)
- [Credential Proxy](./credential_proxy.md)
- [Server environment and data-directory strategy](../URL_GENERATION_AND_ENV_STRATEGY.md)
- [Electron packaging and reset behavior](../../../autobyteus-web/docs/electron_packaging.md)
