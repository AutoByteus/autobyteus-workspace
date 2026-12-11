# Design Spec — autobyteus-779: edit the test vault from a test instance

## Solution And Approval Basis

- Current solution revision ID: `SR-009`
- Approved requirements baseline: SR-008 (UC-002 narrowed by the founder, DEC-005); earlier SR-004, approved by the founder 2026-12-11 ("Yes, let's keep it in the scope of this ticket"). REQ-002 was dropped in SR-006 (DEC-004, founder: "Okay, then why do we need this environment variable? … If it's useful, then keep it. I mean, you're the solution designer. I trust you can have reasonable solution design."). Requirements baseline SR-008.
- Behavior-defining supplements: [analysis-report.md](analysis-report.md) (SR-001), recommendation accepted.
- User approval of the design: `Not required` (the founder's rule: an architecture review Pass counts as design approval). The data contract below is shown to him in the SR-005 message.
- Design status: `Ready`
- Canonical investigation notes: [investigation-notes.md](investigation-notes.md) (S-19…S-31, P-1)
- Authorities read: `.claude/skills/solution-designer/references/design-principles.md` (2026-12-11, in full), root `DESIGN.md` (2026-12-11), `TESTING.md` §Test vault and §Isolated desktop instance (2026-12-11), design-examples.md: not used (narrow change on existing owners).
- Project design-principle conflicts: none. DESIGN.md rule 9 (no cross-version compatibility) is respected. An older installed app is refused, not adapted to (see the Backward-Compatibility Rejection Log).

## Current-State Read

- A server chooses its vault once at startup in `selectSecretVaultSource` (`autobyteus-server-ts/src/secret-management/secret-vault-source.ts`). It picks the test vault when `AUTOBYTEUS_TEST_VAULT` is set and the data folder is not the real `~/.autobyteus/server-data`. There are three callers: `server-runtime.ts` L122–126, `standalone-application-host/standalone-data-dir.ts` L48–52, and the live harness `test-support/test-vault/live-server-vault.ts`.
- `SecretVaultRuntime.initialize` (`secret-vault-runtime.ts` L33–40) opens the test source only through `openReadOnlyTestVault` (`test-vault/read-only-test-vault.ts`). That gives a `SecretManagementService` over the autobyteus-ts `ReadOnlySecretVaultStore`, a `node:sqlite` connection opened `readOnly` with `query_only` (`secret-vault-sqlite-schema.ts` L40–44). Every write throws `SECRET_VAULT_READ_ONLY`.
- Settings saves go through `SecretManagementService.saveForConsumer` → `store.saveEntry` (`secret-management-service.ts` L74). Removes go through `store.removeEntry` (L83). Encryption happens in the service, with the vault's root key and metadata. The store only holds the 4-column encrypted row.
- The isolated launcher (`pnpm isolated-app`) passes only the isolated baseline plus the selector to Electron (`scripts/electron-launch/launchEnvironment.mjs` L35–36). The Electron main passes the same to the server (`electron/server/serverRuntimeEnv.ts` L46–47). The shared list is `electron/server/isolatedBaselineEnv.json` (`testVaultSetting`, L54). The launcher refuses apps whose `isolated-launch.json` contract is below `REQUIRED_ISOLATED_LAUNCH_CONTRACT = 1` (`appExecutable.mjs` L19). Builds write contract `1` (`build/scripts/isolatedLaunchMarker.ts` L11).
- How test harnesses keep the environment clean:
  - Server test setup keeps, in e2e-like folders, only `AUTOBYTEUS_*` names that match `TEST_KNOBS`, which includes `/^AUTOBYTEUS_TEST_/` (`tests/setup/test-environment-isolation.ts` L121–122, L135).
  - Built test servers get a sanitized environment with explicit extras only (`test-support/live-e2e/test-runtime-bootstrap.mjs` L256–266).
- Live refusals are reported as `provider refused <Provider>: <kind>` (`test-support/test-vault/live-provider-test.ts` L43–48). They do not name the key or how to replace it.
- There is no structural problem. The read-only rule is the only obstacle to UC-005, and the owners are clean.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale:
  - About 12 production files across three packages (server: 5 plus 1 new; web scripts/Electron: 6; test-support: 1), plus tests and 3 docs.
  - Each change is small: one new store, one new field on an existing type, one launcher option, one message.
- Architectural risk: `High`
- Risk rationale:
  - It adds a write path to a secret store that has been read-only by invariant since the test vault existed.
  - Every worktree, live suite and isolated instance on the machine shares that store.
  - It changes a TESTING.md rule ("Read-only, like a test database").
  - It adds an opt-in launch setting, which must never reach automated test servers.
  - A mistake here either corrupts the founder's only test keys or lets a test silently write them.
- Escalation trigger:
  - Any need to write IDs outside `isKnownSecretId`, to change the vault schema or encryption, or to make anything other than the isolated launcher able to turn editing on.
  - Any evidence that concurrent readers fail while a write runs (P-1 says they do not).

## Architecture Investigation Evidence

| Source / Probe | Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| S-19 | `secret-vault-source.ts` (whole file) | One decider; test variant is `{kind, directory}` | Add `access` to the test variant, decided there | — |
| S-20 | `secret-vault-runtime.ts` L33–40 | Test source always opened read-only | Branch on `access` | — |
| S-21 | `read-only-test-vault.ts`; autobyteus-ts `open-test-vault.ts` | Verified open = location policy + read-only store + verification; returns root key + metadata | Reuse `openVerifiedTestVault` for both modes; the editable one adds a writer | — |
| S-22 | `secret-vault-sqlite-schema.ts` L40–44; migration `20260726090000_add_secret_vault` | Read-only connection: `readOnly`, `query_only`, `busy_timeout=1000`. Table `secret_entries(secret_id PK, nonce len 12, ciphertext, authentication_tag len 16)` | Writer upserts the 4 columns, as `secret-entry-repository.ts` does through Prisma | — |
| S-23 | `provider-credential-catalog.ts` L57–62, L123–127 | `isKnownSecretId` = fixed provider/search/login-token/test-only IDs + `provider.openai-compatible.<slot>.api-key`; the same set the file import accepts (`local-environment-secret-import-service.ts` L120) | Editable writes are allowed for exactly these IDs | — |
| S-24 | `secret-management-service.ts` L59, L74, L83, L147 | Save/remove go through one store call; batch is used by the importer only | Editable store implements `saveEntry`/`removeEntry`; `saveBatch` stays refused | — |
| S-25 | `launchEnvironment.mjs` L26–45; `serverRuntimeEnv.ts` L39–49, L86; `isolatedBaselineEnv.json` L54 | Selector forwarded by name from one shared JSON; test update feed set only by an explicit launch option (L42–43) | The edit setting follows the same path: named in the JSON, set only by the launch option | — |
| S-26 | `appExecutable.mjs` L17–27; `isolatedLaunchMarker.ts` L11 | Apps state an isolated-launch contract number | Contract 2 = "forwards the test-vault edit setting"; `--edit-test-vault` needs ≥ 2 | — |
| S-27 | `cli.mjs` L9–20, L45–99; `instanceLifecycle.mjs` L79, L226–251, L320, L413 | `restart` replays the record's settings (`testUpdateFeedUrl` stored in the record) | Store `editTestVault` in the instance record; restart replays it | — |
| S-28 | `test-environment-isolation.ts` L121–122, L135; `test-runtime-bootstrap.mjs` L256–266 | `AUTOBYTEUS_TEST_*` survives as a test knob; every other `AUTOBYTEUS_*` is removed; built servers get explicit env only | Name the setting `AUTOBYTEUS_EDIT_TEST_VAULT` (not `AUTOBYTEUS_TEST_…`), so harnesses drop it | — |
| S-29 | `app-config.ts` L457–459, L466–472 | `AppConfig.get` also reads the data folder's `.env`, which generic Settings writes | Superseded in SR-009 (DI-001, S-34): `process.env` alone is not enough, because `AppConfig.initialize` copies the `.env` into it first. The server takes the value through a launch intake that runs before AppConfig | — |
| S-30 | `live-provider-test.ts` L43–48; autobyteus-ts `provider-secret-id.ts` L42–55; `test-vault-policy.test.ts` L45–49 | Refusal message has no key name; Gemini maps to two IDs by slot | REQ-004 message design | — |
| S-31 | root `package.json` L8; `writable-vault-target.ts` L1–6; no `tsx` in the workspace | `pnpm test-vault` builds the server first; `setup` needs Prisma migrations | REQ-002 cannot be met for `setup` without running another version's CLI (DEC-004) | Founder's answer |
| P-1 | [prototype/editable-test-vault-write.mjs](prototype/editable-test-vault-write.mjs), [log](prototype/editable-test-vault-write.log) | Real `node:sqlite` (Node 22.23.1), synthetic DB with the real migration DDL. A separate reader process (readOnly + query_only, connection held open) sees an upsert and an insert from a read-write connection; the reader's own write fails "attempt to write a readonly database"; no lock-up; only `test-vault.db` remains after the write (rollback journal removed) | Writes while other worktrees hold read-only connections are safe | Not measured: a write during a reader's open statement (it waits up to `busy_timeout`, as in SQLite's documented behavior) |

## Intended Change

An isolated instance started with `--edit-test-vault` opens the test vault editable. Saving a provider key in its Settings writes the test vault; deleting a custom provider there removes its key from the test vault. Every other server stays read-only, as today. A live test refused for credentials or credits names the secret ID and the replace step.

## Change Scope (Mandatory)

- **In scope:** UC-005 (save from a test instance), UC-001/UC-002 (one key at a time, through UC-005), UC-004 (refusal message). Preserved: UC-003, UC-006, UC-007. The changes are in four places:
  - server vault source and runtime: the new editable store;
  - isolated launcher and the Electron env pass-through;
  - the live-test refusal message;
  - three docs (TESTING.md §Test vault, `secret_management.md` §Test Vault, `docs/isolated-app-instances.md` provider keys).
- **Derived consumers:**
  - `SecretVaultSource` is read by `secret-vault-runtime.ts` (branches on `access`), `selectedTestVaultPaths` (unchanged: it denies agent file tools the directory in both modes), `live-server-vault.ts` and `standalone-data-dir.ts` (pass the new input field explicitly).
  - The instance record is read by `instanceLifecycle.mjs` (`restart`, `list`).
- **Deliberately left alone:**
  - The product vault, its start order and Settings on normal nodes (REQ-005).
  - `pnpm test-vault setup|status|remove` (unchanged; the file import stays, SR-003).
  - Docker test nodes (read-only mount, no edit setting).
  - The web UI (no new screen; the existing API-key Settings save path is used).
  - IDs outside `isKnownSecretId`: MCP `mcp.<uuid>`, `app-config.<uuid>` and `integration.github.token` keep refusing with `SECRET_VAULT_READ_ONLY` in an editable instance, because they belong to one instance's data and must not pollute the shared vault.
  - `test.github.token` is known, but no Settings card writes it. It stays a file-import secret.
- **REQ-002:** dropped (DEC-004, SR-006). The everyday key change no longer uses the commands.
- **Project rule files:** `TESTING.md` changed (§Test vault, the read-only bullet). `DESIGN.md` and `RELEASE.md` are not changed.
- **Follow-ups:** none found.

## Terminology

- **Editable test instance:** an isolated desktop instance started with `pnpm isolated-app start --edit-test-vault` and the selector set.
- **Access:** `read-only` (every test server, as today) or `editable` (an editable test instance only).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-005 | Changed | Isolated launcher → Electron → server: `selectSecretVaultSource` → `openReadOnlyTestVault`; Settings save → `saveForConsumer` → `ReadOnlySecretVaultStore.saveEntry` throws `SECRET_VAULT_READ_ONLY` (S-19…S-25) | Launcher `--edit-test-vault` → `AUTOBYTEUS_EDIT_TEST_VAULT=true` → Electron → server → source `access: editable` → `openEditableTestVault`; Settings save → `EditableTestVaultStore.saveEntry` → upsert in `test-vault.db` | DS-001, DS-002 |
| UC-001, UC-002 | Changed | Plain-text file + `pnpm test-vault setup --source … --replace` (S-07) | Any secret the product's Settings writes: through UC-005. Secrets with no product Settings screen (`provider.anthropic.login-token`, `test.github.token`; S-33) and many keys at once: the unchanged file import (UC-002 narrowed, DEC-005, SR-008) | DS-002; file import unchanged |
| UC-003 | Passing through | Every test server opens read-only (S-04, S-28) | Same; the edit setting cannot reach harness servers (S-28), and the source defaults to `read-only` only when the setting is absent from the launch environment, not by inference | DS-001 |
| UC-004 | Changed | `provider refused X: kind` (S-30) | `provider refused X: kind; replace test-vault key <id> (…)` for credential/credit refusals | DS-003 |
| UC-006, UC-007 | Passing through | Application source unchanged | Unchanged; the edit setting is ignored with the selector on real app data | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| [analysis-report.md](analysis-report.md) | Options and recommendation | DEC-001 | The design builds its "smaller step" | Accepted by the founder |
| [prototype/](prototype/) | P-1 write-while-readers probe | REQ-003 | Validates the writer premise | Evidence, disposable |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `No`
- Structural triggers:
  - **A second implementation of an interface** (`SecretVaultStore`). It earns its place: it is a real second behavior (writes with an ID policy), not a forwarder.
  - **A new opt-in setting crossing three processes.** It follows the existing selector path (one JSON name list). No new channel.
  - **Ruled out:** a duplicated policy (the writable-ID set reuses `isKnownSecretId`, the import's own rule) and a schema change (none).
- Deliberate deviations: none.
- Root cause classification: `No Design Issue Found` (the read-only rule was a deliberate invariant; the founder now changes it for one launch mode).
- Refactor needed now: `No`
- Evidence: S-19…S-25.
- Design response: extend the source type and add one store, on the existing owners.
- Intentional deferrals: none.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section.
- Shown to the founder in the SR-005 message (conversation, 2026-12-11). He asked why the new environment setting is needed; answer: it carries the launch option from the launcher through the app to the server, on the existing selector path. He accepted: "If it's useful, then keep it."

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Launch option | `pnpm isolated-app start` command line | `--edit-test-vault` (flag) | This instance may save keys into the selected test vault | The person (or the Solution Designer for the founder) | `cli.mjs` `parseArgs` |
| Instance record | isolated-app instance registry (JSON, launcher-owned) | `editTestVault: boolean` (always written) | Replayed by `restart` | `instanceLifecycle.mjs` start | `instanceLifecycle.mjs` restart, list |
| Launch environment | Launcher → Electron main → server process env | `AUTOBYTEUS_EDIT_TEST_VAULT` = `true` | Editing requested. Only `true` is valid; any other non-blank value fails server startup | `launchEnvironment.mjs` (only from `launch.editTestVault`; an inherited value is dropped) | `serverRuntimeEnv.ts` `pickBaselineEnv` (forwards by name), `test-vault-edit-intake.ts` (captures and deletes it at module evaluation, before `AppConfig`); `server-runtime.ts` calls `launchTestVaultEditSetting()` (SR-009). The `secret-vault-source.ts` L17 comment is corrected in code to say the same, and it imports the name constant from the intake rather than re-exporting it |
| Shared name list | `electron/server/isolatedBaselineEnv.json` | `testVaultEditSetting: "AUTOBYTEUS_EDIT_TEST_VAULT"` | The one place the web side names the setting | — | `launchEnvironment.mjs`, `serverRuntimeEnv.ts` |
| App capability marker | `<resources>/isolated-launch.json` | `isolatedLaunchContract: 2` | This build forwards the edit setting (contract 1 + edit) | `isolatedLaunchMarker.ts` | `appExecutable.mjs` (`--edit-test-vault` needs ≥ 2; plain launches still need ≥ 1) |
| Vault source (in-process) | `selectSecretVaultSource` → `SecretVaultRuntime.initialize` | test variant gains `access: "read-only" \| "editable"` | How the runtime opens the test vault | `selectSecretVaultSource` (only decider) | `SecretVaultRuntime` |
| Source input (in-process) | Callers → `selectSecretVaultSource` | `testVaultEditSetting: string \| undefined` (required field) | The raw launch value | `server-runtime.ts` (`launchTestVaultEditSetting()` from the launch intake), `standalone-data-dir.ts` and `live-server-vault.ts` (explicit `undefined`: never editable) | `selectSecretVaultSource` |
| Vault entry | `<vault>/test-vault.db` `secret_entries` | `secret_id, nonce, ciphertext, authentication_tag` (unchanged) | One encrypted key | `setup` import (unchanged) **and now** `EditableTestVaultStore` | Every test server |
| Live refusal message | test output (skip reason / strict failure) | text | See example | `liveUnavailableReason` | Founder, agents |

- **Identities:**
  - A vault entry is identified by `secret_id`; the editable store accepts exactly `isKnownSecretId`.
  - An instance record by its instance ID (unchanged).
- **Invariants:**
  - `access: "editable"` exists only when all three hold: the selector is set, the data folder is not the real app data, and `AUTOBYTEUS_EDIT_TEST_VAULT=true` was in the process's **launch** environment. It is captured by `test-vault-edit-intake.ts` before `AppConfig` loads the data folder's `.env` (SR-009, DI-001), so a `.env` line, whether written by generic Settings or by hand, never turns editing on and never fails startup.
  - Order of checks in `selectSecretVaultSource` (AR-004):
    1. A blank selector with no edit setting gives `application`.
    2. On the real app data folder, the selector and the edit setting are both ignored (application, existing notice), even when the edit value is invalid, so REQ-005 holds and the desktop never fails to start because of it.
    3. A non-blank edit value other than `true` is refused: `TEST_VAULT_EDIT_SETTING_INVALID`.
    4. `true` without a selector is refused: `TEST_VAULT_EDIT_WITHOUT_SELECTOR`.
    5. Otherwise the result is `test` with `access` editable or read-only.
  - The edit setting without a selector fails startup (`TEST_VAULT_EDIT_WITHOUT_SELECTOR`). An invalid value fails startup (`TEST_VAULT_EDIT_SETTING_INVALID`).
  - On real app data, the selector and the edit setting are both ignored, with the existing notice.
  - A value is never logged. The runtime announces `Secret vault: test vault <dir> (editable: provider keys)`.
- **Lifecycle:**
  - A save upserts the entry.
  - Built-in provider keys have no "clear" action in Settings (`llm-provider-service.ts` L199–212). `removeEntry` is reached only by `deleteCustomProvider` (L184–196) and by the rollbacks in `createCustomProvider` (L164–171) and `saveQwenConfiguration` (L248–254), all with known IDs (AR-002).
  - Remove stays allowed, because the rollbacks need it. Its effect on the shared vault: deleting a custom OpenAI-compatible provider in an editable instance deletes that provider's key (`provider.openai-compatible.<slot>.api-key`) for every worktree. A failed Qwen save rolls back the Qwen key it just wrote. This is documented in TESTING.md's editable-instance line.
  - Batch writes are refused.
  - The vault files are not created, migrated or re-permissioned by the server. The verified open requires them to exist, and SQLite keeps the file mode.
- **Examples:**

```text
# start (Solution Designer, for the founder)
AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault pnpm --silent isolated-app start --edit-test-vault --from-worktree --build
# after a release that carries contract 2:
AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault pnpm --silent isolated-app start --edit-test-vault --app /Applications/AutoByteus.app

# refusals
pnpm isolated-app start --edit-test-vault              -> USAGE_ERROR --edit-test-vault needs AUTOBYTEUS_TEST_VAULT
... --edit-test-vault --app <contract-1 app>           -> APP_TEST_VAULT_EDIT_UNSUPPORTED (app predates test-vault editing; use --from-worktree --build)
server with AUTOBYTEUS_EDIT_TEST_VAULT=yes             -> startup fails TEST_VAULT_EDIT_SETTING_INVALID
Settings save of an MCP secret in an editable instance -> SECRET_VAULT_READ_ONLY (unchanged)
```

```json
{ "instanceId": "…", "testUpdateFeedUrl": null, "editTestVault": true }
```

```text
provider refused OpenAI: invalid_or_missing_credentials; replace test-vault key provider.openai.api-key (Settings of an isolated instance started with --edit-test-vault, or pnpm test-vault setup --source <file> --replace)
provider refused Gemini: quota_or_billing_blocked; replace test-vault key provider.google.ai-studio.api-key or provider.google.vertex-express.api-key (…same steps…)
provider refused DeepSeek: rate_limited                                  (unchanged: nothing to replace)
```

(The Gemini IDs come from `providerSecretId("GEMINI", "geminiAiStudioApiKey")` and `providerSecretId("GEMINI", "geminiVertexExpressApiKey")`, never literals; other providers from `providerSecretId(provider)`. A provider it cannot map gets the steps without an ID.)

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-005 | Start editable instance | option, selector, app marker | record `editTestVault`, env | Yes (contract 2 added for the old-app refusal) |
| UC-005 | Server start | env setting, selector, data dir | — | Yes; invalid/without-selector refusals added |
| UC-005 | Save provider key | — | `secret_entries` upsert | Yes (P-1) |
| UC-005 | Delete a custom provider / save rollback (`deleteCustomProvider`, `createCustomProvider`, `saveQwenConfiguration`) | — | `secret_entries` delete (shared vault) | Yes |
| UC-005 | Save MCP / app-config / integration secret | — | none; `SECRET_VAULT_READ_ONLY` | Yes |
| UC-005 | `restart` | record `editTestVault`, selector | env | Yes (record field added after the walk found restart would drop it) |
| UC-003 | Live suite / built server on the host while an editable instance writes | `secret_entries` | — | Yes (P-1; the setting cannot reach them, S-28) |
| UC-003 | Docker test node (read-only bind mount) while an editable instance writes | `secret_entries` | — | Not proven by P-1 (host processes only): residual risk R-1 |
| UC-004 | Credential refusal | provider name → `providerSecretId` | message | Yes |

- Checks run: P-1 on synthetic data with the real migration DDL (no real vault opened; scratch folder deleted by the script).
- Contract changes the validation caused:
  - `editTestVault` was added to the instance record (restart).
  - The contract-2 marker was added, so an older installed app is refused instead of silently starting read-only.
  - The setting was renamed off the `AUTOBYTEUS_TEST_` knob prefix (S-28).

## Persisted Data / State Transition Decision

- Stored subjects:
  - `test-vault.db` `secret_entries`: one file, under 20 rows.
  - The isolated-app instance records: local JSON, a few entries.
- Change:
  - The vault schema and encryption are unchanged; only a second writer is added.
  - The instance record gains `editTestVault`.
- Decision: `Directly Usable — No Migration`.
- Rationale:
  - Vault rows written by the editable store are byte-for-byte the shape the import writes. They use the same service encryption and the same root key.
  - An instance record written before this change has no `editTestVault`. Such an instance was started read-only, and `restart` replays it read-only: `record.editTestVault === true` is false for it. This replays what was actually launched; it does not guess.
  - Records are disposable launcher state; `stop` removes them.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-005, UC-003, UC-006 | - | `pnpm isolated-app start --edit-test-vault` | Server's vault runtime opened editable | `selectSecretVaultSource` (decision); `SecretVaultRuntime` (opening) | The only way editing turns on |
| DS-002 | Primary End-to-End | UC-005, UC-001, UC-002 | - | Settings → API keys → Save | Row in `test-vault.db` | `SecretManagementService` | The founder's key change |
| DS-003 | Bounded Local | UC-004 | DS live test at `liveProviderTest` catch | Provider error | Skip/failure reason | `liveUnavailableReason` | The founder learns which key to replace |

**Area:**
- web: `cli.mjs`, `instanceLifecycle.mjs`, `instanceRegistry.mjs` (keeps records as given), `launchEnvironment.mjs`, `appExecutable.mjs`, `isolatedLaunchMarker.ts`, `isolatedBaselineEnv.json`, `serverRuntimeEnv.ts`;
- server: `server-runtime.ts`, `standalone-data-dir.ts`, `secret-vault-source.ts`, `secret-vault-runtime.ts`, `test-vault/read-only-test-vault.ts`, new `test-vault/editable-test-vault.ts`, `services/secret-management-service.ts`, `catalog/provider-credential-catalog.ts`;
- autobyteus-ts: `open-test-vault.ts`, `read-only-secret-vault-store.ts`, `secret-vault-sqlite-schema.ts`, `secret-vault-store.ts`, `provider-secret-id.ts`;
- test-support: `live-provider-test.ts`, `live-server-vault.ts`.

## Primary Execution Spine(s)

- DS-001: `cli.mjs parseArgs → instanceLifecycle.start (checks selector + app contract ≥ 2, writes record) → buildIsolatedLaunchEnvironment (sets AUTOBYTEUS_EDIT_TEST_VAULT=true) → Electron main → buildServerProcessEnv/pickBaselineEnv (forwards it) → server-runtime → selectSecretVaultSource (access: editable) → SecretVaultRuntime.initialize → openEditableTestVault (openVerifiedTestVault + writer connection) → SecretManagementService`
- DS-002: `Settings UI → existing GraphQL/REST save → saveForConsumer (authorize, encrypt) → EditableTestVaultStore.saveEntry (isKnownSecretId? upsert : SECRET_VAULT_READ_ONLY) → test-vault.db`

## Return Or Event Spine(s)

- DS-002 returns the existing save result and event (`withEvent("SAVE")`). Settings shows the key as configured through `hasEntry`, which is read on the read-only connection. That connection sees the committed write (P-1).

## Bounded Local / Internal Spines

- DS-003 (attached at the `liveProviderTest` catch): `error → liveUnavailableReason → classifyProviderAccessError → (credential/credit kind) testVaultReplaceHint(provider) → reason`.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The person asks for an editable test instance; the launcher refuses without a selector or with an app that cannot forward the setting. It records the choice and launches with the setting. Electron forwards it by name. The server's one decider turns it into `access: editable` only on non-real data with a selector, and the runtime opens the verified vault plus one writer connection. | launch option, launch env, vault source | `selectSecretVaultSource` | harness stripping (existing), app contract |
| DS-002 | A save is authorized and encrypted by the service, as on every node. The editable store writes only known provider-key IDs and refuses the rest exactly as before. | secret ID, encrypted entry | `SecretManagementService` / `EditableTestVaultStore` | known-ID policy (catalog) |
| DS-003 | A classified credential or credit refusal gets the secret ID(s) and both replace steps appended. Other kinds are unchanged. | refusal kind, secret ID | `liveUnavailableReason` | ID mapping (`providerSecretId`) |

## Spine Actors / Main-Line Nodes

`parseArgs`, `instanceLifecycle.start/restart`, `buildIsolatedLaunchEnvironment`, `pickBaselineEnv`, `selectSecretVaultSource`, `SecretVaultRuntime.initialize`, `openEditableTestVault`, `SecretManagementService.saveForConsumer/remove`, `EditableTestVaultStore`, `liveUnavailableReason`.

## Ownership Map

```text
selectSecretVaultSource (server secret-vault-source.ts; existing, modified)
- Decides: Now: application vs test(directory). After: also access read-only | editable, and refuses an invalid or selector-less edit setting.
- Holds or writes: nothing
- Used by: DS-001 (server-runtime, standalone-data-dir, live-server-vault)
- Does not own: opening the vault (SecretVaultRuntime); where the setting comes from (callers)

SecretVaultRuntime (secret-vault-runtime.ts; existing, modified)
- Decides: which opener runs, by source.access
- Creates: the service (via openReadOnlyTestVault / openEditableTestVault)
- Publishes to: server log (location + access, no values)
- Does not own: write policy (EditableTestVaultStore)

openEditableTestVault + EditableTestVaultStore (server test-vault/editable-test-vault.ts; planned)
- Decides: which writes are allowed (isKnownSecretId), else SECRET_VAULT_READ_ONLY; batch refused
- Holds or writes: one read-write node:sqlite connection (busy_timeout 5000) on the verified database path; secret_entries rows
- Creates: SecretManagementService over itself (as read-only-test-vault.ts does)
- Used by: DS-001 open, DS-002 save/remove
- Does not own: verification and reads (ReadOnlySecretVaultStore via openVerifiedTestVault, autobyteus-ts); encryption (SecretManagementService); the ID set (ProviderCredentialCatalog)

Isolated launcher (web scripts cli.mjs, instanceLifecycle.mjs, launchEnvironment.mjs, appExecutable.mjs; existing, modified)
- Decides: whether an edit launch is allowed (selector present, app contract ≥ 2)
- Holds or writes: instance record editTestVault; the launch env value
- Does not own: whether the server honors it (selectSecretVaultSource)

Electron server env (electron/server/serverRuntimeEnv.ts; existing, modified)
- Decides: nothing new; forwards the named setting in the isolated policy
- Does not own: validation (server)

liveUnavailableReason (test-support/test-vault/live-provider-test.ts; existing, modified)
- Decides: the reason text
- Does not own: refusal classification (provider-access-classification.ts), ID mapping (provider-secret-id.ts)
```

## Thin Entry Facades / Public Wrappers

`openEditableTestVault` is the opener, not a facade: it combines the verified open, the writer connection and the service. Its sibling `openReadOnlyTestVault` is kept as is.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Known-ID policy | DS-002 | EditableTestVaultStore | `providerCredentialCatalog.isKnownSecretId` | One rule for what the test vault may hold (same as import) | A second list would drift |
| Harness stripping | DS-001 | automated tests | existing allowlists (S-28) | Keep UC-003 | None: no change, a test proves it |
| App capability check | DS-001 | launcher | contract number | Refuse old apps clearly | A silent read-only start would look like a broken save |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Verify + read test vault | openVerifiedTestVault, ReadOnlySecretVaultStore | autobyteus-ts secrets/vault, server test-vault | `open-test-vault.ts` | Reuse | — |
| Write a vault entry with node:sqlite | upsert, saveEntry, DatabaseSync | autobyteus-ts vault, server persistence | `secret-entry-repository.ts` (Prisma only; the server's own DB) | Create New (4-column upsert/delete in the editable store) | Prisma is bound to the server's own database; the test vault is a separate file. Opening a second Prisma client for one table is heavier than two statements |
| Which IDs may be written | isKnownSecretId, listFixedSecretIds | catalog, import service | `provider-credential-catalog.ts` L123 | Reuse | — |
| Forward a setting to an isolated server | testVaultSetting, pickBaselineEnv | web scripts, electron server | `isolatedBaselineEnv.json`, `launchEnvironment.mjs`, `serverRuntimeEnv.ts` | Extend | — |
| Refuse incapable apps | isolatedLaunchContract | appExecutable, marker | `appExecutable.mjs` L19 | Extend (contract 2) | — |
| Key name for a provider | providerSecretId | autobyteus-ts | `provider-secret-id.ts` L42 | Reuse | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Launch option | `--edit-test-vault` | Yes | Yes | Low | — |
| Setting | `AUTOBYTEUS_EDIT_TEST_VAULT` | Yes | Yes | Low (deliberately not `AUTOBYTEUS_TEST_…`, S-28) | Comment says why |
| Source field | `access: "read-only" \| "editable"` | Yes | Yes | Low | — |
| Store | `EditableTestVaultStore` | Yes | Yes | Low | — |
| Record field | `editTestVault` | Yes | Yes | Low | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "May this server write the test vault?" | `selectSecretVaultSource`; launcher check | Separate owners | Launcher refuses to *request* it on bad input (user feedback before launch). The server alone *decides* it (it must also guard non-launcher starts). They answer different questions; the server never trusts the launcher | None |
| 1 | Writable ID set | catalog `isKnownSecretId`; import service L120 | One owner | Catalog; both use it | None |
| 1 | The setting's name | `isolatedBaselineEnv.json` (web); server constant | Separate owners | Two packages with no shared import, like the selector today (`test-vault-setting.ts` + JSON). A web unit test pins the JSON value to the literal | None |
| 1 | Encryption of a written entry | `SecretManagementService` | One owner | — | — |
| 2 | (re-check of pass 1 verdicts after adding the record field) | — | No new items | — | — |

## Ownership Boundaries

- The server boundary is `selectSecretVaultSource`, then the runtime. Nothing else reads `AUTOBYTEUS_EDIT_TEST_VAULT`.
- Writes go through `SecretManagementService` only. `EditableTestVaultStore` is internal to `editable-test-vault.ts` and is not exported for other callers.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanism | Callers That Must Use It | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `selectSecretVaultSource` | setting parsing, real-data check | server-runtime, standalone-data-dir, live-server-vault | reading the env setting elsewhere | extend the input |
| `openEditableTestVault` | writer connection, upsert SQL | SecretVaultRuntime | another module opening a writable test-vault connection | — |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| server `secret-vault-runtime.ts` | server `test-vault/editable-test-vault.ts` | DS-001 open | Allowed |
| server `test-vault/editable-test-vault.ts` | autobyteus-ts `secrets/vault/open-test-vault.js`, `read-only-secret-vault-store.js` (type), `secret-vault-store.js`, `secret-vault-types.js`, `secret-vault-records.js` (types), `test-vault-location.js` (types/policy); `node:sqlite` | verify, reads, writer connection, errors | Allowed (all leaves; AR-003) |
| server `app.ts`, `server-runtime.ts` | server `test-vault/test-vault-edit-intake.ts` | DS-001 launch value | Allowed (the intake imports nothing) |
| test-support `live-provider-test.ts` | autobyteus-ts `secrets/vault/` other than the import-free naming leaves (`provider-secret-id.ts` and its leaves) and anything loading `node:sqlite` | — | Forbidden (the module-graph guard was narrowed to this in IR-001; confirmed) |
| server `test-vault/editable-test-vault.ts` | server `catalog/provider-credential-catalog.ts` | known-ID policy | Allowed |
| server `test-vault/editable-test-vault.ts` | server `services/secret-management-service.ts` | creates the service | Allowed (as read-only-test-vault.ts does) |
| server `test-vault/editable-test-vault.ts` | Prisma, migrations, the vault runtime, the importer | — | Forbidden (same rule as read-only-test-vault.ts) |
| test-support `live-provider-test.ts` | autobyteus-ts `provider-secret-id.ts` | DS-003 | Allowed |
| any test-support / harness | `AUTOBYTEUS_EDIT_TEST_VAULT` | — | Forbidden (never set) |

Runtime contracts: none new. Collaborators are passed as arguments or imported module singletons that already exist (`providerCredentialCatalog`, `getSecretVaultRuntime`). No new singleton.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `SecretVaultStore` (existing) → `EditableTestVaultStore` | test vault entries | reads delegated to the verified read-only store; `saveEntry`/`removeEntry` for known IDs; `saveBatch` refused | `SecretId` | A second behavior, not a forwarder: adds writes plus the ID policy |
| `openEditableTestVault(directory, policy?)` | editable test vault | verify, open writer, build service | directory | Same return shape as `openReadOnlyTestVault` (`location, service, close`) |
| `SecretVaultSourceInput.testVaultEditSetting` | launch value | raw string or `undefined` | — | Required field |
| `liveUnavailableReason(provider, error)` | refusal text | unchanged signature | provider display name | — |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Action |
| --- | --- | --- | --- | --- |
| EditableTestVaultStore | Yes | Yes | Low | — |
| openEditableTestVault | Yes | Yes | Low | — |
| source input field | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| server `secret-management` | source decision, runtime, editable store | DS-001, DS-002 | Extend |
| web `scripts/isolated-app`, `scripts/electron-launch` | launch option, record, env, app check | DS-001 | Extend |
| web `electron/server` | forwarding | DS-001 | Extend |
| test-support `test-vault` | refusal message | DS-003 | Extend |

## Draft File Responsibility Mapping / Final File Responsibility Mapping

The two mappings are the same; no shared structure was extracted. See the Target mapping below. The one new file, `editable-test-vault.ts`, holds the store and its opener. They are one concern: a writable test-vault connection is only ever created together with its service.

## Reusable Owned Structures Check / Shared Structure Tightness Check

- `SecretVaultSource` is the one shared type that changes.
  - `access` has one meaning and exists only on the test variant.
  - It does not duplicate `kind`; `application` has no access.
  - Overlap risk is Low.

## Applied Patterns

None beyond the existing store interface (a second implementation).

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility | Must Not Contain |
| --- | --- | --- | --- |
| `autobyteus-server-ts/src/secret-management/secret-vault-source.ts` | Modify | `access` on the test variant; `testVaultEditSetting` input; `TEST_VAULT_EDIT_SETTING_NAME`; refusals `TEST_VAULT_EDIT_SETTING_INVALID`, `TEST_VAULT_EDIT_WITHOUT_SELECTOR` (SecretVaultError); comment why the name avoids the `AUTOBYTEUS_TEST_` knob prefix | env reads |
| `autobyteus-server-ts/src/secret-management/secret-vault-runtime.ts` | Modify | branch on `access`; announce `(read-only)` / `(editable: provider keys)` | write policy |
| `autobyteus-server-ts/src/secret-management/test-vault/editable-test-vault.ts` | Add | `openEditableTestVault`, `EditableTestVaultStore` (reads delegated; upsert/delete on known IDs; batch refused; writer closed with the vault) | Prisma, migrations, importer, file creation, chmod |
| `autobyteus-server-ts/src/secret-management/test-vault/read-only-test-vault.ts` | Keep | read-only opener | — |
| `autobyteus-server-ts/src/secret-management/test-vault/test-vault-edit-intake.ts` | Add (SR-009) | Imports nothing. At module evaluation it takes `process.env.AUTOBYTEUS_EDIT_TEST_VAULT` and deletes it. It exports `launchTestVaultEditSetting(): string \| undefined` and owns the name constant; `secret-vault-source.ts` re-exports or imports it. The precedent is `node-access/launch-credential-intake.ts` | Any other import, validation (the source decider owns that) |
| `autobyteus-server-ts/src/app.ts` | Modify (SR-009) | Import the intake as its second line, right after `launch-credential-intake.js` and before anything that loads `AppConfig` | — |
| `autobyteus-server-ts/src/server-runtime.ts` | Modify | pass `launchTestVaultEditSetting()` (from the intake below; never `process.env` or `AppConfig.get`); wrap the `selectSecretVaultSource` call **in place** (L122, before `configureFileToolDeniedPaths` L127–134) in a try that calls `fatalAfterPrerequisiteUnwind` with `SECRET_VAULT_INITIALIZATION_FAILED`; do not move it (AR-004) | — |
| `autobyteus-server-ts/src/standalone-application-host/standalone-data-dir.ts` | Modify | pass `testVaultEditSetting: undefined` (standalone hosts never edit) | — |
| `test-support/test-vault/live-server-vault.ts` | Modify | pass `testVaultEditSetting: undefined` | — |
| `test-support/test-vault/live-provider-test.ts` | Modify | replace hint for `invalid_or_missing_credentials` and `quota_or_billing_blocked` | classification |
| `autobyteus-server-ts/src/secret-management/test-vault/test-vault-commands.ts` | Modify (comment only) | "the only writer" → "the file import; an editable test instance also writes provider keys" | — |
| `autobyteus-ts/src/secrets/vault/secret-vault-types.ts` | Modify | add `TEST_VAULT_EDIT_SETTING_INVALID`, `TEST_VAULT_EDIT_WITHOUT_SELECTOR` to the closed `SecretVaultErrorCode` union (L10–23) (AR-003) | — |
| `autobyteus-ts/src/secrets/vault/secret-vault-store.ts` | Modify (comment only) | L12–15 "Two stores implement it" → three, naming the server's editable test-vault store (AR-003) | — |
| `autobyteus-web/electron/server/isolatedBaselineEnv.json` | Modify | `testVaultEditSetting` | — |
| `autobyteus-web/electron/server/serverRuntimeEnv.ts` | Modify | forward the edit setting in `pickBaselineEnv` | validation |
| `autobyteus-web/scripts/electron-launch/launchEnvironment.mjs` | Modify | drop inherited value; set it from `launch.editTestVault` | — |
| `autobyteus-web/scripts/electron-launch/appExecutable.mjs` | Modify | `TEST_VAULT_EDIT_LAUNCH_CONTRACT = 2`; error `APP_TEST_VAULT_EDIT_UNSUPPORTED` | — |
| `autobyteus-web/build/scripts/isolatedLaunchMarker.ts` | Modify | `ISOLATED_LAUNCH_CONTRACT = 2` (doc comment: 2 adds the edit setting) | — |
| `autobyteus-web/scripts/isolated-app/cli.mjs` | Modify | `--edit-test-vault` for `start` only (restart replays the record; the option on `restart` is a `USAGE_ERROR`); USAGE text | — |
| `autobyteus-web/scripts/isolated-app/instanceLifecycle.mjs` | Modify | selector check, contract check, record `editTestVault`, pass `launch.editTestVault` on start and restart; restart without the selector and `editTestVault: true` → `USAGE_ERROR` naming the selector | — |
| `autobyteus-web/scripts/isolated-app/instanceRegistry.mjs` | Keep | stores the record as given (no field validation; checked) | — |
| `TESTING.md` §Test vault | Modify | read-only bullet: "except an isolated instance started with `--edit-test-vault`, whose Settings save provider keys into the vault" + the command; that deleting a custom provider in such an instance removes its key for every worktree; refusal-message line | — |
| `autobyteus-server-ts/docs/modules/secret_management.md` §Test Vault | Modify | writers: the file import and an editable test instance (known IDs only) | — |
| `docs/isolated-app-instances.md` provider keys | Modify | `--edit-test-vault`, contract 2, what stays refused | — |
| Tests | Add/Modify | see Guidance | — |

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `secret-management/test-vault/` | Persistence-Provider | Yes | Low | Sibling of the read-only opener |

## Derived Layering

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: none. The read-only opener stays: it is still the path for every non-edit start.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By | Notes |
| --- | --- | --- | --- |
| Comment "These are the only writers of the test vault" (test-vault-commands.ts L63, secret_management.md) | No longer true | Updated text | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Let `--edit-test-vault` launch any contract-1 app and let it start read-only | Installed app predates the change | Rejected | Refuse with `APP_TEST_VAULT_EDIT_UNSUPPORTED`; use a worktree build until a release carries contract 2 |
| Run the installed app's bundled CLI from `pnpm test-vault` to avoid a build (REQ-002) | No build | Rejected (DESIGN rule 9: another version's code on the current vault) | REQ-002 dropped (DEC-004) |
| Read the edit setting through `AppConfig.get` like the selector | Symmetry | Rejected | A launch intake captures and deletes the value before `AppConfig` loads the `.env` (SR-009). A `.env` line is ignored, and the server's child processes (agent shells) never inherit the launch value |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Write policy | `saveEntry`: `if (!providerCredentialCatalog.isKnownSecretId(entry.secretId)) throw readOnly(); upsert(...)` | Allowing every ID because the service already authorized the consumer | MCP/app-config/integration secrets are per-instance and would pollute the shared vault |
| Setting read | `selectSecretVaultSource({ ..., testVaultEditSetting: launchTestVaultEditSetting() })` in server-runtime only | `config.get(...)` or `process.env[...]` after AppConfig | S-29, S-34 (DI-001) |

## Change / Refactor Sequence

1. Server: source type and input; editable store and opener; runtime branch; startup call sites. Unit tests.
2. test-support: refusal hint and its unit test (`test-vault-policy.test.ts`).
3. Web: JSON name, `pickBaselineEnv`, launch env, contract 2 and check, CLI option, lifecycle and record. Node tests.
4. Docs.
5. Validation (API/E2E): the AC-003 journey on a throwaway vault.

## Key Tradeoffs

- **A changed key is saved twice** (the app's Settings, then the test instance's). The founder accepted this with T (DEC-003).
- **Before a release with contract 2,** an editable instance needs a worktree build. The founder asks the Solution Designer to start it, so the build cost is the Solution Designer's, not his.
- **Writes are limited to known IDs.** The founder cannot add an arbitrary secret from Settings. Settings has no such card anyway.

## Risks

- **A write while another worktree's reader is mid-statement waits** up to the reader's `busy_timeout` (1 s) or the writer's (5 s). A failure surfaces as the existing save error, never as corruption.
- **Root-key exposure is unchanged:** the editable instance reads the same key file the read-only one does.
- **R-1 (AR-004):** P-1 tested readers on the host only. A Docker test node reads the vault through a read-only bind mount, and file locks across that mount may not be honored, so a read during a write is not measured. The possible outcomes are bounded:
  - A hot journal it cannot roll back gives a read error (`SECRET_VAULT_UNAVAILABLE`/busy).
  - A torn read of a row fails AES-GCM authentication, never giving a wrong key. `SecretManagementService.resolveForUse` then marks that node's vault `CORRUPT` (`secret-management-service.ts` L117–120, L183–190), and every later resolve on that node fails until it restarts.
  - The node cannot write, so the vault is not damaged.
  - The worst case: that one throwaway test node fails its remaining live checks until it is restarted. This is rare, since saves happen only when the founder changes a key. The failure is loud, the vault file is not harmed, and the impact is bounded.
  - Accepted; not tested.
- **A person could export `AUTOBYTEUS_EDIT_TEST_VAULT=true` and start a server by hand.** That is an explicit act on a non-real data folder with a selector. This is accepted and documented, and harness servers cannot inherit it (S-28).

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-005 start → save → configured | Pass | — |
| UC-005 restart | Fixed | Restart replays the record, so the edit choice would be lost; `editTestVault` added to the record |
| UC-005 with the installed contract-1 app | Fixed | Would start read-only and saves would fail confusingly; contract 2 + refusal added |
| UC-005 save of MCP/app-config/integration secret | Pass | Refused as today |
| UC-005 two editable instances at once | Pass | SQLite serializes writers; last save wins (same as two imports) |
| UC-003 live suite, e2e folder, exported setting | Fixed | `AUTOBYTEUS_TEST_VAULT_EDITABLE` would survive as a `TEST_KNOBS` match; renamed to `AUTOBYTEUS_EDIT_TEST_VAULT` |
| UC-003 built test server / Docker node | Fixed | Explicit env only / read-only mount. The validation row had claimed P-1 for Docker nodes; split out and recorded as R-1 |
| Order of checks on real data with an invalid edit value | Fixed | Order stated; real-data ignore first (REQ-005) |
| UC-005 remove triggers | Fixed | Real triggers named (custom-provider delete, save rollbacks); shared-vault effect documented |
| UC-006 desktop on real data with the setting exported | Pass | Selector and setting ignored, existing notice |
| Data-folder `.env` holding the setting | Fixed (SR-009) | `process.env` alone failed: dotenv copies the `.env` into it before server-runtime (DI-001 probe). A launch intake now runs first; a `.env` line is ignored on every node |
| UC-004 Gemini (two IDs), unknown provider | Pass | Both IDs named; an unmapped provider gets the steps without an ID |
| UC-007 normal node | Pass | Application source unchanged |
| Overlap check settled; each dependency used; inventory covers the area | Pass | — |

## Guidance For Implementation

- **Reproduction to start from:** none. Today, a Settings save in an isolated instance with the selector set returns `SECRET_VAULT_READ_ONLY`. AC-003 turns this into a pass for the editable instance only.
- **Writer connection:** `new DatabaseSync(location.databasePath)`, then `PRAGMA busy_timeout=5000`. Open it only after `openVerifiedTestVault` succeeds, and close it in `close()` before the verified vault closes (which zeroizes the key). Upsert as in P-1. Delete by `secret_id`.
- **Tests to add or change:**
  - Server unit tests for `selectSecretVaultSource`: editable, invalid value, no selector, real data dir.
  - `EditableTestVaultStore` on a synthetic vault created by the existing `synthetic-test-vault.ts` helper:
    - a known-ID save is read back through a separate read-only open;
    - unknown IDs and batch are refused;
    - remove works.
  - A runtime announce test.
  - `test-vault-policy.test.ts`: the new messages, including Gemini.
  - Web node tests:
    - `parseArgs`;
    - the lifecycle refusals (no selector, contract 1);
    - the record replay on restart;
    - the launch env drops an inherited value;
    - `pickBaselineEnv` forwards the setting.
  - The marker integration test expects 2.
  - The server test-environment isolation test: `AUTOBYTEUS_EDIT_TEST_VAULT` is removed in unit and e2e folders.
- **DI-001 regression tests (SR-009, AR-008):**
  1. An intake unit test, modeled on `tests/unit/node-access/launch-credential-intake.test.ts`: it captures, trims and deletes the value.
  2. A regression test from the DI-001 probe: a data-folder `.env` with `AUTOBYTEUS_EDIT_TEST_VAULT=true` and no launch value. After the intake and `AppConfig.initialize`, `testVaultEditSetting` is `undefined`; a selector-only start stays read-only; a node without a selector still starts.
- **Validation (AC-003):** an isolated instance from a worktree build on a **throwaway** test vault, created with `pnpm test-vault setup` from a fake-keys file in a scratch folder:
  - save a fake key, then check `pnpm test-vault status` on that vault shows it CONFIGURED;
  - a server started without the option refuses a save;
  - the fake value appears in no log.
  - Never point the journey at `~/.autobyteus-test/vault`.
- **Notes from ARCH-REV-001:**
  - `isolated-launch-marker.integration.test.ts` L51 asserts `REQUIRED_ISOLATED_LAUNCH_CONTRACT === ISOLATED_LAUNCH_CONTRACT`. With 1 and 2 they now differ by design: change it to "the built contract ≥ the required one" plus "the built contract ≥ `TEST_VAULT_EDIT_LAUNCH_CONTRACT`".
  - `restart` of an `editTestVault: true` record applies the same contract ≥ 2 check as `start`.
  - Update the marker doc comment: 2 adds forwarding of the test-vault edit setting; 1-only builds stay launchable without `--edit-test-vault`.
- **Values:** never log or print a value. Error details name IDs only.
