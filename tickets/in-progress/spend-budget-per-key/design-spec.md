# Design Spec: Provider Organizations In The Key Vault (autobyteus-1097, part A of 937)

## Solution And Approval Basis

- Solution revision: SR-021, 2027-01-02. Design status: `Ready`
- Requirements: `requirements-doc.md`, `Approved`, SR-016, **part A only** (UC-022 to UC-033, REQ-108, 109, 111 to 114, AC-110, 111, 114 to 122). Approved by the founder, reference there
- Contract: `data-contract.md`, sections 1, 2, 5 (part A) and 7
- User approval of the design: not required beyond DEC-111 (stored data), which is given
- Investigation: `investigation-notes.md`; findings cited as A-xx
- Authorities read: see the notes. Conflicts with the general principles: none

Paths: `S/` = `autobyteus-server-ts/src/`, `T/` = `autobyteus-ts/src/secrets/`, `W/` = `autobyteus-web/`, `K/` = `S/secret-management/keyrings/`, `M/` = `S/app-data-migrations/`.

## Current-State Read

`OwnKeyrings` holds one encrypted record `vault.keyrings`: per keyring the key in use and a list of keys, each with ID, label, entry of the secret, date and facts. That one record is payer and secret at once. `NodeKeyrings` chooses between this node's keys and a connected node's (`SharedVaultClient`). `RunKeys` gives each run its key and keeps it. Usage rows store the key's ID as `key_id`. Exchange keeps the ID; removal deletes label, choice and entry together. The owners are right; the record is not.

## Task Size And Architectural Risk

- Size: `Large`. About 30 source files in three packages, two stored records, two tables, one route family, one wire contract, GraphQL, pages, about 60 test files that mostly change names
- Risk: `High`. Conversion of the Key Vault and of stored usage, contract between nodes, key resolution for every paid call
- Escalation: any need to read or rewrite a provider secret, to change a usage amount, or to touch part B goes back to the Solution Designer

## Intended Change

The record gets the true model: a keyring holds organizations, each with zero or one key. Today's data is converted by adding the new form beside the old one. Names follow the model through server, nodes, usage and pages.

## Change Scope

- In scope: UC-022 to UC-031. UC-032 and UC-033 keep their behavior; their code follows the names
- Derived consumers of the changed record: below, "Consumers Of The Summary"
- Left alone: `RunKeys`' rules, `SharedVaultClient`'s timing and states, sharing and access keys, `OtherSecrets`, custom providers, which Gemini way or search service is chosen (only the Gemini service's answer without a key changes, DS-3), `KeyProblem`'s fields and kinds, saved conversations, the identity digest of usage rows, `vault.connection`'s place. Everything of part B in the design branch: `VaultManager`'s tabs, `VaultBudgetsTab`, `VaultSpendingTab`, `spend.*` texts, `forgetNodeRuntimeReading` in the store, limits on the card, `keyBudget` in the runtimes row
- Follow-ups: FU-001

## Use Cases And Production Paths

| UC | Current path | Target path | Spine |
| --- | --- | --- | --- |
| UC-022, 033 | Prisma migrations -> vault opens -> `20261220_label_saved_keys` | The same, then `20270102_provider_organizations` | DS-1 |
| UC-023, 024, 025, 027 | Page -> `keyVaultStore` -> `/vault/keyrings/...` -> `KeyVault` -> `NodeKeyrings` -> `OwnKeyrings` -> entries | Same path, organization routes | DS-2 |
| UC-026 | The same to `NodeKeyrings.use` (own record or the connection's choice) | Same path | DS-2 |
| UC-028 | Call -> `RunKeys.keyFor` -> `SecretManagementService.resolveKey` -> `NodeKeyrings.resolve` -> `OwnKeyrings.read` or `SharedVaultClient.resolve` | Same path; "no key" is a state of the organization in use. Gemini: `GeminiConfigurationService` names the chosen way first, and no longer looks at the key | DS-3 |
| UC-029 | `SharedVaultClient` -> HTTPS -> `VaultSharing.list/read` -> `OwnKeyrings` | Same path, new messages | DS-3, DS-4 |
| UC-030 | Usage event -> `UsageBillingResolver` -> stored rows -> `TokenUsageDisplayNames` -> GraphQL -> pages | Same path, new names | DS-5 |
| UC-031 | Importer -> `OwnKeyrings.importSavedKeys` | Same path | DS-2 |
| UC-032 | `EvaluationInstanceModelAccess` -> view, resolve; client -> add route | Same path | DS-3 |

## Relevant Supplemental Artifacts

| Artifact | Relation |
| --- | --- |
| `data-contract.md` | The contract of this design; approved basis |
| `prototype/organization-model-prototype.test.ts.txt` | Proof of the model on the real vault; not production code |
| UI/UX specification of the Product Team: `tickets/in-progress/spend-budgets-937/` (`tickets/done/...` once integrated) in the design repository, branch `design/spend-budgets-937`, commit eaa23a5e | The pages, binding for part A: `ui-ux-spec.md` rules K-1 to K-12, C-5, R-1 (without the stop), T-1, T-2 and every row marked A; `ui-copy.md` rows marked A; pictures VIS-001 to 017, 065, 081, 084, 085, without their tabs Budgets and Spending |
| Its running pages, code of eaa23a5e | Source for the pages. Take from it only what "Pages" below names |

## Task Design Health Assessment

- Posture: behavior change with a data refactor. Design issue found: yes
- Trigger: one record with two subjects and two lifetimes (A-01). Response: split inside the same owner; no new owner
- Trigger: a released migration depends on live code (A-04). Response: freeze it now, because this change would break it
- Root cause: `Shared Structure Looseness`
- Refactor needed now: yes, both. Deviations from principles: none
- Residual risk: after the update the originals stay unread (FU-001)

## Data Contract

- Location: `data-contract.md`, sections 2, 5 and 7. Shown to the founder on 2027-01-02 (model and conversion). DEC-113, decided by me, makes the conversion safer and is told to him

| Record | Field changes | Written by | Read by |
| --- | --- | --- | --- |
| Vault entry `vault.provider-organizations` (new) | `keyrings.<keyring>: { inUse, organizations: [{ id, label, entryId, key: null or { addedAt, baseUrl?, servingConfig? } }] }` | `OwnKeyrings` | `OwnKeyrings` |
| Vault entry `vault.connection` | `organizationChoices` for `keyChoices` | `VaultConnectionStore` | The same |
| `token_usage_analytics_daily_facets`, `token_usage_run_runtime_models` | `provider_organization_id` for `key_id` | Analytics repository, runtime model codec | The same |
| Summary of a keyring (page, connected nodes) | `{ id, inUse, organizations: [{ id, label, key: null or {...} }] }`, never `entryId` | `NodeKeyrings`, `VaultSharing` | Page, `SharedVaultClient`, evaluation instance |
| Shared read | Body `{ keyring, organizationId }`; answer `{ organizationId, label, addedAt, baseUrl?, servingConfig?, value }` | `VaultSharing` | `SharedVaultClient` |
| Usage row sent | `organization: { id, label, state }` for `key` | `TokenUsageDisplayNames` | Token tab, Token Statistics |

Invariants, checked by the reader of the record and by tests: an ID is one organization; an entry belongs to one organization; a secret's entry exists exactly when `key` is not null; `inUse` is `null` or names an organization of the keyring; a keyring without organizations is left out.

### Validation

| UC | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-022 | Convert | Both old records | New record, `organizationChoices` | Yes |
| UC-023 | Remove the key | Record | `key: null`, entry removed, in one transaction | Yes |
| UC-023 | Enter a new one | Record | `key`, same `entryId`, in one transaction | Yes |
| UC-024 | Remove the organization | Record | Organization gone; entry removed if it still has a key | Yes |
| UC-025 | Add; name taken | Record | Organization, key, entry; refused: nothing | Yes |
| UC-028 | In use without key | Record | Nothing; `KEY_REMOVED` with the label | Yes |
| UC-029 | Key removed at the sharing node | List: `key: null`; or a fresh list and a read answered with 404 | Nothing; the held value is dropped at the next list. After a 404 the list is read again and answers | Yes |
| UC-030 | Name a payer | Usage ID, all labels | Nothing | Yes: an organization without a key still has its label |
| UC-031 | Import | `entryId` | Key into that organization, or a new one | Yes |

Checks run: notes A-10, A-14. Change caused by the validation: none in the model; the conversion adds instead of replacing (A-03).

## Persisted Data Decision

`Migration Required`, for the two vault records and the two columns: the stored names say "key" for the payer, and the old form can't express an organization without a key. Direct use would need a permanent mapping, which `DESIGN.md` rule 10 forbids. Nothing can be rebuilt from another source.

### Checklist of the migration guideline (section 2)

1. **Need.** Above.
2. **Availability.** The app, new work with other sign-ins, MCP and application secrets do not depend on it. Only vault provider keys do: without the new record the existing state `KEY_INDEX_MISSING` answers, which names Migrations. This holds for a healthy vault. An entry that can't be decrypted closes the vault in `VaultEntries.read`, whoever reads it first, as today (DEC-114).
3. **Source and target.** One released form of each record since v1.5.20-beta.5 (A-02). Inventory below. The founder's data was not read, by his rule.
4. **Disposition.** Converted, already current (skipped), or failed with everything untouched. No partial result.
5. **Commit and retry.** One vault transaction writes both records (`VaultEntries.write`). Retry at the next start. Backup: the originals, which are never changed, removed or overwritten by the conversion.
6. **Current-only boundary.** Old forms only in `M/frozen/` and the two migration folders. Current code never reads `vault.keyrings`, `keyChoices` or `key_id`.
7. **Cost.** Two small records; one `UPDATE` per table on rows with a payer (A-10).
8. **References.** `inUse` and `organizationChoices` name organization IDs; usage names them too. The IDs do not change, so no reference is rewritten. An ID without an organization is today's "removed".
9. **Evidence.** "Tests And Evidence" below.
10. **Lessons.** `label-saved-keys` (port to the vault, value-free messages), `token-usage-earlier-usage-rows` (adds, keeps the old figures). Rejected: replacing the record in place, because a failure would close the whole vault (A-03); a database copy, because it would keep secrets that the owner later removes; a second copy of `vault.connection`, because it would keep an access key after Disconnect. Independent review: architecture reviewer, code reviewer.

### Shape inventory and fixtures

| Shape | Source | Result | Fixture |
| --- | --- | --- | --- |
| V1 Empty record | New installation | Empty record | `empty` |
| V2 One key "Default", `addedAt: null`, entry = keyring | Labelled in December | Organization "Default" | `labelled` |
| V3 Several keys, added entries `<keyring>.<id>`, one in use | Key Vault page | Same order, same in use | `several` |
| V4 `inUse: null` with keys left | The key in use was removed | `inUse: null` | `none-in-use` |
| V5 Qwen with `baseUrl`, Vertex AI Search with `servingConfig` | Page, or moved in December | In `key` | `facts` |
| V6 Test-only keyrings | Page | The same | in `several` |
| V7 No record, unlabelled entries | Before labels | Labelled, then converted | `before-labels` |
| V8 Record present, label migration failed while removing the old settings | A-04 | Label migration skips the record, removes the settings; then converted | `cleanup-failed` |
| V9 Decrypted content that is not JSON or not in the released form | A defect | Failed, untouched; the vault stays `READY`, other secrets work | `broken` |
| V10 `vault.keyrings` can't be decrypted | Damage of the stored entry | Failed, untouched; the vault is `CORRUPT`, as today | `damaged` |
| C1 No connection; C2 `keyChoices: {}`; C3 a choice; C4 a choice of a key that is gone there | Page | The same map | `connection-*` |
| C5 The connection, as V9; C6 the connection, as V10 | As there | As there; no new record is written | `connection-broken`, `connection-damaged` |
| U1 Usage without payer; U2 with one; U3 with a removed one | Both tables | Same value in the new column | `usage` |

### Migration Plan

| Step | Owner | Source -> target | Validation | Failure |
| --- | --- | --- | --- | --- |
| 1 Columns | `prisma/migrations/20270102120000_provider_organization_usage/migration.sql` | For each table `ADD COLUMN "provider_organization_id" TEXT`, then `UPDATE ... SET "provider_organization_id" = "key_id" WHERE "key_id" IS NOT NULL` | `token-usage-current-schema-readiness.ts` asks for the new column | As every Prisma migration: the start reports it. Nothing old has changed |
| 2 Labels | `20261220_label_saved_keys`, frozen | Entries from before labels -> `vault.keyrings` | Frozen reader | As today |
| 3 Organizations | `20270102_provider_organizations`, last in the registry | `vault.keyrings` -> `vault.provider-organizations`; `vault.connection` gets `organizationChoices`, keeps its other fields | Strict frozen reader of the source; reads the new record back with a frozen reader of the target and compares | `FAILED`, value-free message, nothing written, next start tries again |

- Step 3: `requiredOnStartup`, `STARTUP_ONLY`, prerequisite `20261220_label_saved_keys`, no capability: the vault itself says that its record is missing. If the new record exists already it reads it and reports `SKIPPED`.
- Every earlier migration is classified in `provider-organizations-predecessors.ts`, as `application-memory-folders` does it:
  - `vault-record`: `20261220_label_saved_keys`. It writes the source, so it is the prerequisite; the prerequisites are taken from this list. It needs no follow-up migration: this one waits for it, and it is `STARTUP_ONLY`, so it never runs again after it has succeeded.
  - `none`: the other ten. None reads or writes a vault record or one of the two usage columns; `20261223_token_usage_earlier_usage_rows` inserts usage rows without a payer (A-06).
  - A test compares the list with every migration registered before this one, so one that nobody has classified fails it.
- The IDs carry the day of the design. If a later migration is merged first, both move to the end with a later date; the test then asks for its class.

**Port.** `M/domain/keyring-index-writer.ts` is replaced by `M/domain/vault-records.ts`:

```ts
/** The vault's own records (`vault.*`), as text, for the migrations that convert them. A migration can ask whether another entry exists, never read it. */
export type VaultRecords = Readonly<{
  has(entryId: string): Promise<boolean>;
  read(recordId: string): Promise<string>;
  /** All of it or nothing. */
  write(records: ReadonlyArray<Readonly<{ id: string; text: string }>>): Promise<void>;
}>;
```

A content that the frozen readers refuse fails the migration and nothing else: the migration never calls `markCorrupt`. An entry that can't be decrypted is `VaultEntries`' decision: it marks the vault CORRUPT and throws; the migration ends `FAILED`, does not catch that away, and nothing resets the health or reads past the owner.

The registry fills it with the live `VaultEntries` and refuses `read` and `write` of an ID that does not begin with `vault.` (QR-102). It adds a boundary, not a forwarding: text instead of `SecretValue`, and the limit to records.

**Frozen.** `M/frozen/released-labelled-keys.ts`: the released form of `vault.keyrings` with its strict reader; both migrations use it. The label migration gets the writing of the first index (today `firstKeyringIndex`, `labelSavedKeys`) into its own folder; the registry still passes it `KEYRING_IDS`.

## Spines

| ID | Scope | Use cases | Start -> end | Governing owner |
| --- | --- | --- | --- | --- |
| DS-1 | Primary | 022, 033 | Start -> Prisma migrations -> vault opens -> migration runner -> label migration -> organizations migration -> `VaultRecords` -> routes open | `AppDataMigrationRunner` |
| DS-2 | Primary | 023 to 027, 031 | Page -> `keyVaultStore` -> route -> `KeyVault` -> `NodeKeyrings` -> `OwnKeyrings` -> `VaultEntries` -> summary back | `OwnKeyrings` for the record, `KeyVault` for the command |
| DS-3 | Primary | 028, 029, 032 | Call -> `RunKeys` -> `SecretManagementService` -> `NodeKeyrings` -> `OwnKeyrings` or `SharedVaultClient` -> key or `KeyProblem` | `NodeKeyrings` |
| DS-4 | Return-event, at DS-3 `SharedVaultClient` | 029 | Sharing node's list -> held values kept or dropped | `SharedVaultClient` |
| DS-5 | Return-event, at DS-3 after the call | 030 | Usage event -> `UsageBillingResolver` -> usage rows -> `TokenUsageDisplayNames` -> GraphQL -> pages | Token usage |

Narratives:

- **DS-2, key removed.** `DELETE .../organizations/:id/key` -> `KeyVault.removeKey` (refused on a connected node, as today) -> `OwnKeyrings.removeKey` sets `key: null` and removes the entry in one transaction; `inUse` is not touched -> the summary goes back, the page shows "No key" and puts the cursor into the empty field.
- **DS-2, key entered.** `PATCH .../organizations/:id` with `value`. With a saved key this is today's exchange. Without one it is a new key: value required, for Vertex AI Search the serving config too, for Qwen the address as on adding, tested first. `OwnKeyrings` writes `key` and the entry; `inUse` follows the rule below.
- **DS-3, no key.** `NodeKeyrings` looks at the organization in use: none -> `NO_KEY_IN_USE`; without key -> `KEY_REMOVED` with its label. Today's `KEY_REMOVED` of a connected node with a choice that is gone stays, without a label.
- **DS-3, Gemini.** Client -> `GeminiConfigurationService` -> `resolveGeminiKey` -> `RunKeys` -> `NodeKeyrings`. The service names the way from the chosen mode alone: `AI_STUDIO` -> `aiStudio`, `VERTEX_EXPRESS` -> `vertexExpress`, `VERTEX_PROJECT` with project and location -> `vertexProject`. `unconfigured` is left for no chosen mode and for a project without its two fields. Whether the key is there, only its owner says, so text, image, audio and video get the refusal with provider and label, and on a connected node also `VAULT_NOT_REACHABLE`, `SHARING_OFF` and the others. The three statuses for the page stay as they are.
- **DS-3, a refused read.** A connected node holds no value, its list (up to 60 s old) still shows the key, and the read gets a 404. `SharedVaultClient` reads the list again, as today, and now answers with `selected()`: the label if the organization is there without a key, none if it is gone. Should the new list show a key again, it is `KEY_REMOVED` with the label in hand; the next call works.

## Ownership

```text
OwnKeyrings (K/own-keyrings.ts; existing, modified)
- Decides: Now: which key is in use after add and remove; label rules. After: the same for organizations, and when entering a key puts one in use.
- Holds or writes: Now: vault.keyrings, every key's entry. After: vault.provider-organizations, every key's entry.
- Used by: DS-2, DS-3, sharing, importer.
- Does not own: another node's organizations (SharedVaultClient), the choice on a connected node (VaultConnectionStore), old forms (migrations).

NodeKeyrings (K/node-keyrings.ts; existing, modified)
- Decides: own vault or the connected one; why this node has no usable key in its own vault.
- After: one private function `selected(keyring)` answers organization with key, or the problem; `resolve` and `describe` both use it.

KeyVault (S/key-vault/key-vault.ts; existing, modified)
- Decides: which command is allowed here; the facts Qwen and Vertex AI Search need; the service's first choice.

SharedVaultClient (T/shared-vault-client.ts; existing, modified)
- Decides: freshness and held values. After: a listed organization without a key gives KEY_REMOVED with its label, and its held value goes at the same place where a removed key's goes today. Every refusal for want of a key comes from `selected()`, also after a refused read.

GeminiConfigurationService (S/llm-management/services/gemini-configuration-service.ts; existing, modified)
- Decides: Now: the chosen way, and whether it has a usable key. After: the chosen way alone.
- Used by: DS-3, the Gemini clients, model facts.

Provider-organizations migration (M/migrations/provider-organizations/; planned)
- Decides: the conversion. Holds: nothing. Used by: DS-1.

RunKeys, UsageBillingResolver, TokenUsageDisplayNames: decisions unchanged, names follow.
```

**The one rule for "in use"** (in `keyring-index.ts`, used by add, enter and import): `inUse` stays if there is one; else the organization that gets the key, when no other one of the keyring has a key; else `null`.

Off-spine concerns: label rules, record form and strict reader (`keyring-index.ts`, serving `OwnKeyrings`); value-free messages (the migration). Thin entries: the two route files; they hold no rule.

### Reuse check

| Need | Searched | Found | Decision |
| --- | --- | --- | --- |
| Transaction over several vault entries | `write(` | `vault-entries.ts` `write` | Reuse |
| A "record is missing" state | `KEY_INDEX_MISSING` | `own-keyrings.ts` `readIndex`, `key-vault.ts` `page` | Reuse; only its detail text changes |
| Reason for a missing key | `KeyProblem` | `key-problem.ts` | Reuse `KEY_REMOVED` |
| "organization" for another subject | `organization` | Runtime account's `organization`, Agent Org | No conflict: different types; in tables the full `provider_organization_id` |

### Naming

| Today | After | Where |
| --- | --- | --- |
| `StoredKey` | `StoredOrganization` with `key: StoredKey or null` (`addedAt` and `KeyFacts`) | `keyring-index.ts` |
| `newKeyId`, `addedKeyEntryId`, `FIRST_KEY_LABEL` | `newOrganizationId`, `organizationEntryId`, `FIRST_LABEL` | the same |
| `KEYRING_INDEX_ENTRY_ID = "vault.keyrings"` | `"vault.provider-organizations"` | the same |
| `KeySummary`; `KeyringSummary.keys` | `OrganizationSummary`; `.organizations` | `shared-vault-messages.ts` |
| `ResolvedKey.keyId` | `organizationId` | `resolved-key.ts` |
| `keyChoices` | `organizationChoices` | `vault-connection-store.ts`, `node-keyrings.ts` |
| `addKey`, `changeKey`, `removeKey`, `useKey` | `addOrganization`, `changeOrganization`, `removeKey` (the key alone), `removeOrganization`, `useOrganization` | `node-keyrings.ts`, `key-vault.ts`; the store as in the design |
| `KeyNames`, `keyNames()` | `OrganizationNames`, `organizationNames()` | `node-keyrings.ts`, `token-usage-display-names.ts` |
| `heldKeyIdOf` | `heldOrganizationIdOf` | `run-keys.ts`, `usage-billing-resolver.ts` |
| `keyId` / `key_id` of usage | `providerOrganizationId` / `provider_organization_id` | usage domain, codecs, Prisma |
| `UsageKey`, `UsageKeyGraphql`, `key` | `UsageOrganization`, `UsageOrganizationGraphql`, `organization` | usage figures, GraphQL, web |

Unchanged because they mean the secret or its place: `keyring`, `RunKeys`, `ResolvedKey`, `KeyProblem`, `resolveKey`, `describeKey`, `KEY_INDEX_MISSING`, `VAULT_KEY_NOT_FOUND` (access keys use the code too). Its texts: "This organization no longer exists."; and "This organization has no key." for Use and Remove key where there is none.

### Ownership Overlap Check

| Pass | Item | Owners | Verdict | What changes |
| --- | --- | --- | --- | --- |
| 1 | Why there is no key | `NodeKeyrings.resolve` and `.describe` each look up in use | One owner | `selected()` in `NodeKeyrings` |
| 1 | The same before a Gemini call | `GeminiConfigurationService.toRuntimeSelection` and `NodeKeyrings` | One owner: `NodeKeyrings` | The selection follows the mode alone. Searched for the same elsewhere: web search, DeepSeek Harness and the relays ask the key's owner |
| 1 | The same for a connected vault | `SharedVaultClient.selected` | Separate: it also weighs reachability and held values. A change of freshness touches only it | - |
| 1 | Which organization gets in use | `add`, `importSavedKeys`, now also entering a key | One owner | One function in `keyring-index.ts` |
| 1 | The form of `vault.keyrings` | Live `keyring-index.ts`, label migration through the live writer | One owner | Frozen copy; live code loses it |
| 1 | Payer and secret | `StoredKey` | Two subjects in one | `StoredOrganization` and its `key` |
| 2 | Does a secret exist | Entry, and `key` in the record | One owner: `OwnKeyrings` writes both in one transaction, as today | - |
| 2 | Form of the summary | `keyringSummary`, used by page and sharing | One owner | - |
| 2 | Nothing new | | | |

## Boundaries, Dependencies And Interfaces

| From | To | |
| --- | --- | --- |
| Routes | `KeyVault`, `VaultSharing` | Allowed |
| `KeyVault` | `NodeKeyrings`, Gemini and search services | Allowed |
| `NodeKeyrings`, `VaultSharing`, importer | `OwnKeyrings` | Allowed |
| `K/*` | `VaultEntries` | Allowed |
| Migrations | `M/domain`, `M/frozen`, node | Allowed |
| Migrations | `K/*`, `autobyteus-ts` | Forbidden; the boundary test checks it |
| Registry | Live `VaultEntries` through `getSecretVaultRuntime().requireOwners()`, at execution | Allowed, as today |
| Anything but `OwnKeyrings` | The record `vault.provider-organizations` | Forbidden |
| Anything in current code | `vault.keyrings`, `keyChoices`, `key_id` | Forbidden |

No new singleton, event or registry. Collaborators are passed as today. The existing dependency of `TokenUsageDisplayNames` on `getSecretVaultRuntime()` stays.

| Interface | Identity | Responsibility |
| --- | --- | --- |
| `POST /vault/keyrings/:keyring/organizations` | Keyring | Add with label and key; 201 and the keyring |
| `PATCH .../organizations/:organizationId` | Both | Label, key, facts; what is left out stays |
| `DELETE .../organizations/:organizationId/key` | Both | The key alone |
| `DELETE .../organizations/:organizationId` | Both | The organization, with a key it may still have |
| `PUT .../in-use` | `{ organizationId }` | Choose; refused without a key |
| `POST /vault/shared/read` | `{ keyring, organizationId }` | One key for a connected node; 404 without one |

Each is singular and explicit. The routes stay owner actions: `node-route-permissions.ts` names only the shared reads apart, whose paths do not change.

**An unconverted vault.** `NodeKeyrings.open()` reads the own record before it reads the connection (not with a `testTarget`, which reads no connection): one conversion writes both, so without the first the second is not in its form either. Otherwise the connection's reader would mark the whole vault CORRUPT (A-03). A connected node then answers `KEY_INDEX_MISSING` like any other.

### Consumers Of The Summary

| Consumer | Decision |
| --- | --- |
| `KeyVault.connect` (first choice of a service), `NodeKeyrings.view` `ownKeysUnused`, `KeyVault.showTestKeys` | Count organizations **with a key** |
| `NodeKeyrings.connect` keeps choices | If the organization is listed, also without a key |
| `EvaluationInstanceModelAccess.keyringKeys` | Unchanged: an organization in use without a key is named as not copied, with the reason |
| `SharedVaultClient` held values | Kept only for listed organizations whose key has the same `addedAt` |
| Provider status (`getStatusForConsumer`) | Through `describe`: no key means `MISSING` |
| `ModelMetadataProvisioningService.createGeminiStrategy`, the other reader of the Gemini selection | Code unchanged. With AI Studio chosen and no key it now takes the path of every other provider without a key: curated facts, reported as `CURATED_FALLBACK` instead of `CURATED_ONLY`. The facts are the same, and no page shows the word |
| `ProviderRelayAccess.keyOf`, `statusOf` | Unchanged: label or problem |

## Pages

Take from the design, with the app's file as the base (A-13). Where its specification says nothing, the app's present state counts. The design is older in three visible things, which stay as the app has them: "partly priced" for older usage whose unpriced tokens are not known (Token tab, Token Statistics), the message after another runtime account is chosen, and the shown names of applications in Others.

| File | Take |
| --- | --- |
| `W/components/settings/vault/VaultKeyList.vue`, `VaultKeyField.vue`, `VaultKeyNewRow.vue`, `VaultOptionKeys.vue` | All differences for organizations, and nothing else. In `VaultKeyList.vue` the app's rows for adding stay (`openRows`, `openRow`, `closeRow`, the `watchEffect`, the button without a condition on open rows): |
| | - "Add organization" is there wherever one can be added; each click opens one more row |
| | - The "Default" row opens by itself only when the provider has no organization at all. One without a key is an organization. Cancel: when there is an organization or another open row |
| | - "Remove key" and "Remove" leave open rows and their text alone |
| | - The heads show from two rows on, open ones counted: `organizations.length + openRows.length > 1` |
| `VaultKeysTab.vue` | `ringDot` with `ready`, comments |
| `VaultManager.vue`, `VaultName.vue`, `VaultOtherSecretsTab.vue`, `VaultSecretInput.vue` | Nothing |
| `W/types/keyVault.ts`, `W/services/keyVaultApi.ts`, `W/stores/keyVaultStore.ts` | The organization parts; not `hasSpend`, `spend`, `setBudget`, `readSpend`, `forgetNodeRuntimeReading` |
| `W/components/settings/token-usage/analytics/TokenUsageBreakdown.vue`, `W/components/usage/usageFormatting.ts`, `W/types/usageFigures.ts`, `W/types/tokenUsageAnalytics.ts`, the three GraphQL documents | `organization` for `key`, grouping `ORGANIZATION`. Keep the app's own newer code, such as `format.modelName` |
| `W/components/settings/agent-runtimes/AgentRuntimeRow.vue` | `keyRemoved` ("DeepSeek · Company · No key") and the changed `keyInUse` |
| `W/components/conversation/segments/TurnFailureSegment.vue` | Only the line with provider and label |
| Texts, en and zh-CN: `vaultSettings.ts`, `turnFailure.ts`, `tokenArea.ts`, `agentRuntimesSettings.ts` | The design's wording for organization and key. Not `tab.budgets`, `tab.spending`, `keyBudget` or `spend.*`. Two texts the design has under `spend.` get names that fit here: `usage.column.organization`, and `turnFailure.key.payer` for `turnFailure.key.key` |

`T/key-problem.ts` has the same words for a refused start in English: "The key of Anthropic “Company” was removed." and "Enter a new key or choose another one in Settings → Key Vault, then continue."; "Anthropic refused the key of “Company”."

`W/generated/graphql.ts` is generated again. The iOS demo's operations are checked (TESTING.md).

## Target File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `K/keyring-index.ts`, `own-keyrings.ts`, `node-keyrings.ts`, `vault-connection-store.ts` | Modify | As above |
| `S/secret-management/run-keys.ts`, `sharing/vault-sharing.ts`, `services/secret-management-service.ts` (comments), `provisioning/local-environment-secret-import-service.ts` (comment) | Modify | Names |
| `S/key-vault/key-vault.ts`, `S/api/rest/vault/key-vault-routes.ts`, `shared-vault-routes.ts` | Modify | Commands and routes |
| `S/evaluation-instances/evaluation-instance-client.ts` | Modify | The add route |
| `S/llm-management/services/gemini-configuration-service.ts` | Modify | The selection follows the chosen mode alone |
| `T/resolved-key.ts`, `shared-vault-messages.ts`, `shared-vault-https.ts`, `shared-vault-client.ts`, `key-problem.ts` | Modify | Messages, `KEY_REMOVED`, words |
| `autobyteus-server-ts/prisma/schema.prisma` | Modify | `providerOrganizationId` in both models. `key_id` leaves the schema, with a one-line comment that the column stays as the backup |
| `autobyteus-server-ts/prisma/migrations/20270102120000_provider_organization_usage/` | Add | Step 1 |
| `S/startup/token-usage-current-schema-readiness.ts` | Modify | Column lists |
| `S/token-usage/domain/runtime-model.ts`, `usage-figures.ts`, `projections/token-usage-run-record-state.ts`, `providers/token-usage-display-names.ts`, three files in `repositories/sql/` | Modify | Names |
| `S/agent-execution/domain/agent-run-token-usage.ts`, `events/processors/token-usage/token-usage-event-enrichment-transformer.ts`, `usage-billing-resolver.ts` | Modify | Names |
| `S/api/graphql/types/usage-figures.ts` | Modify | `UsageOrganizationGraphql` |
| `M/domain/vault-records.ts` | Add | Port |
| `M/domain/keyring-index-writer.ts` | Remove | Replaced by the port and the label migration's own code |
| `M/frozen/released-labelled-keys.ts` | Add | Released form |
| `M/migrations/label-saved-keys/` | Modify | Writes its released form itself |
| `M/migrations/provider-organizations/provider-organizations-migration.ts`, `provider-organizations-predecessors.ts` | Add | Step 3; the class of each earlier migration and the prerequisites |
| `M/app-data-migration-registry.ts` | Modify | Port, new last entry |
| `W/` files of "Pages" | Modify | |
| `GLOSSARY.md` | Modify | Key Vault words from the contract, section 1: provider organization, label, key, keyring; "organization in use" |
| `autobyteus-server-ts/docs/modules/secret_management.md`, `token_usage.md`, `llm_management.md`, `evaluation_instances.md`, `autobyteus-server-ts/docs/design/node_access_model.md`, `W/docs/settings.md` | Modify | Where they name keys as payers, the record or the routes |
| `docs/design-cases.md` | Modify | The case of this mistake (written with this design) |
| `M/released-migration-order.json` | Keep | Written at release only |

Folders stay as they are; each new file has one owner. No file mixes transport and rules.

## Removal And Compatibility

| Removed | Why | Replaced by |
| --- | --- | --- |
| `OwnKeyrings.labelSavedKeys`, `firstKeyringIndex`, `SavedKeyFacts` in `keyring-index.ts` | Only the December migration used them | Frozen copy in that migration |
| `KeyringIndexWriter`, `liveKeyringIndexWriter` | Lived on current code (A-04) | `VaultRecords` |
| Routes `/vault/keyrings/:keyring/keys...` | Clean rename | `/organizations...` |
| Texts `removeQuestion`, `removeNoteShared` in their old meaning, `choiceRemoved`, `usage.removedKey`, `usage.unreadableKey`, `usage.column.key`, `turnFailure.key.key` | Say "key" for the payer | The design's texts |

| Rejected compatibility | Why |
| --- | --- |
| Reading `vault.keyrings` or `keyChoices` when the new form is missing | Rule 10, guideline section 4; the state is named instead |
| Writing both forms | Two truths |
| Old and new routes or messages side by side | Rule 9 |

Kept: none in current code. The unread originals are the promised backup.

## Examples

Before and after the conversion:

```json
{ "keyrings": { "provider.qwen.api-key": { "inUse": "3f9c0a1b2c4d", "keys": [
  { "id": "3f9c0a1b2c4d", "label": "Company", "entryId": "provider.qwen.api-key", "addedAt": null, "baseUrl": "https://a.example/v1" } ] } } }
```

```json
{ "keyrings": { "provider.qwen.api-key": { "inUse": "3f9c0a1b2c4d", "organizations": [
  { "id": "3f9c0a1b2c4d", "label": "Company", "entryId": "provider.qwen.api-key", "key": { "addedAt": null, "baseUrl": "https://a.example/v1" } } ] } } }
```

Without its key: `"key": null`. The address goes with the key, because it belongs to it.

## Sequence

1. Frozen form, port, label migration on them; its tests keep their outcomes.
2. Record, `OwnKeyrings`, connection, `NodeKeyrings`, `autobyteus-ts` messages and client, sharing, routes, `KeyVault`.
3. The organizations migration and its tests.
4. Usage: Prisma migration, names, GraphQL.
5. Pages and texts; generated types.
6. Documents; E2E and probes.

Each step type-checks; 1 to 3 go into one commit series, because the record changes with them.

## Risks

| Risk | Answer |
| --- | --- |
| A released node with a failed December cleanup loses labels | V8 and its fixture |
| A half-converted vault | One transaction; compared after writing |
| Key names shown for a payer somewhere | Search for the names in "Naming" and the texts in "Removal" at the end |
| Live tests use the founder's test node | It must run this version before live tests after the merge (rule 9). Updating it is his; until then live suites skip with a reason. The checks of this ticket use two built nodes with invented keys |
| Part B slips in from the design branch | "Pages" and AC-121 |

## Tests And Evidence

| Subject | Layer |
| --- | --- |
| Shapes V1 to V10, C1 to C6 (V9, C5: health `READY`, an MCP and an application secret still readable; V10, C6: health `CORRUPT`, entries unchanged): values kept, originals byte-identical, second run skips, failure writes nothing, no secret read (the port records every read) | `tests/app-data-migrations/provider-organizations/`, `label-saved-keys/` |
| Every migration registered before this one is in the predecessors list; its `vault-record` ones are the prerequisites and `STARTUP_ONLY` | The same folder, over the real registry |
| U1 to U3 on the released tables | `tests/unit/startup/migrations/`, as `token-usage-runtime-models-migration.test.ts` |
| AC-110, AC-114 on the built server, with the ledger of the release (`faithful-upgrade-ledger.ts`); the vault is written by a frozen fixture writer of the released form, with invented keys | `tests/e2e/app-data-migrations/` |
| Rules of the record: every lifecycle row of the contract, section 2; connection; names; Qwen and Vertex keys entered after a removal | `tests/unit/secret-management/`, `key-vault` tests |
| AC-116, 117, 111, 120 | `tests/e2e/secret-management/`, two built nodes. AC-116 also with Gemini on AI Studio: key removed, the refusal names Gemini and the organization |
| The Gemini selection for each mode, with and without a key | `tests/unit/llm-management/gemini-configuration-service.test.ts` |
| Shared client: organization without a key, key put in again; a read refused with 404 while the list is fresh: with the label, without one when the organization is gone | `autobyteus-ts/tests/unit/secrets/shared-vault-client.test.ts` |
| Pages and texts | Web unit tests; browser probe in both languages, wide and 390 px, with pictures (AC-121, 122) |
| Gates | Both typechecks, architecture tests, `codegen:check`, the demo's operation check |

Test helpers that prepare a vault (`tests/e2e/helpers/test-keyrings.ts`, `secret-vault-lifecycle.test.ts`) write the empty current record through `VaultEntries`; production gets no method for them.

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-022 | Columns added -> vault opens -> label migration skipped (done in December) -> conversion -> routes open -> page shows the organizations -> a run gets its key from the same entry | Holds |
| UC-022 failure | Write fails -> `FAILED` -> no new record -> own list answers `KEY_INDEX_MISSING`; the connection is not read -> MCP secrets work -> next start converts | Holds; the first draft marked the vault CORRUPT here, so `open()` reads the own record first |
| UC-022, content not in its form | Frozen reader refuses -> `FAILED`, health `READY` -> as the row above | Holds |
| UC-022, entry can't be decrypted | `VaultEntries.read` -> `CORRUPT` -> `FAILED`, nothing written -> routes open -> the page says the vault can't be read; other secrets are refused, as today | Holds as preserved behavior (DEC-114) |
| UC-033, V8 | Label migration runs again -> finds its released record -> removes the settings -> conversion | Holds only because it is frozen (A-04) |
| UC-023 | Remove key of the one in use -> "No key" -> new run refused with the label -> running run keeps its key -> new key -> same ID and entry, still in use -> Gemini and search choices untouched | Holds |
| UC-023, none in use | "Company" not in use, no other with a key, none in use -> key entered -> in use | Holds through the one rule |
| UC-024 | Key gone -> Remove -> asked -> gone; was it in use, none is -> usage shows "removed organization" | Holds |
| UC-025 to 027 | As today, by organization | Holds |
| UC-028 | In use without key -> refusal before a provider is called | Holds |
| UC-028, Gemini | AI Studio chosen -> "Remove key" -> new run -> selection `aiStudio` -> `resolveGeminiKey` -> `NodeKeyrings`: `KEY_REMOVED`, "Company" -> the card names Gemini and "Company" -> key entered -> works, the mode was never touched | Holds since SR-018; before, the service refused with a bare code (AR-001) |
| UC-028, Gemini, other way | Express has a key, AI Studio is chosen without one -> refused for AI Studio; nothing switches by itself, as today | Holds |
| UC-029 | Key removed at the sharing node -> list within 60 s -> value dropped -> refusal with label; put in again -> new `addedAt` -> new value; the choice stays | Holds |
| UC-029, at once | List 20 s old, no value held -> key removed there -> run here -> read: 404 -> list again -> `selected()` -> refusal with "Company" | Holds since SR-018 (AR-002) |
| UC-030 | Old row with a value from `key_id` -> same ID -> same label; one without a key is still named | Holds |
| UC-031 | Import into an organization whose key was removed -> its entry is the fixed one -> key put in | Holds |
| UC-032 | In use without key -> named as not copied | Holds |

## Guidance For Implementation

- Start from the app's files, not from the design repository's: it is older in places (A-13).
- Never put a record, a label or an entry ID of a real vault into a log or test output.
- Run one heavy test command at a time, with capped workers; servers under `env -i` with an allowlist.
- A question about the pages goes to the Solution Designer, who asks the Product Team.
