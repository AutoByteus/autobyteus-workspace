# Investigation Notes: A Monthly Budget Per Key (autobyteus-937)

Authorities read, 2027-01-02: solution-designer `SKILL.md`, `requirements-engineering.md`, `design-principles.md`; repository `DESIGN.md`.

| Finding | Source | How established |
| --- | --- | --- |
| Daily usage rows name the key that paid (`key_id`, `billing`) | `autobyteus-server-ts/prisma/schema.prisma`, `TokenUsageAnalyticsDailyFacet`; `token-usage-analytics-repository.ts` | Read |
| Counting per key began with the December update | `token_usage_analytics_coverage.billing_recorded_from` | Read |
| Token Statistics already uses UTC days and months | `token-usage-analytics-range-policy.ts` | Read |
| A held key is given out without a check | `src/secret-management/run-keys.ts` `keyFor` | Read |
| Callers of `keyFor` | `secret-management-provider-api-key-resolver.ts`, `provider-relay-proxy-routes.ts`, `provider-relay-access.ts` | Searched |
| Monthly sums, carry-over and earlier months work on the real schema | `prototype/monthly-budget-prototype.mjs` | Run, 7 of 7 |
| DeepSeek: paid-in money does not expire; the balance can be read | https://api-docs.deepseek.com/faq, https://api-docs.deepseek.com/api/get-user-balance | Read |

Not checked yet: the rest of the December plan against today's code.

## How providers model it (2027-01-02, read on their pages)

| Provider | Structure | Monthly limits | Names the organization in its answer |
| --- | --- | --- | --- |
| OpenAI | Organization, project, key | For each of the three levels; an answer 429 at the limit ([spend limits](https://developers.openai.com/api/docs/guides/spend-limits.md)) | `openai-organization` ([reference](https://developers.openai.com/api/reference/overview)) |
| Anthropic | Organization, workspace, key | Workspace; above it the organization ([workspaces](https://platform.claude.com/docs/en/manage-claude/workspaces)) | `anthropic-organization-id` ([API](https://docs.anthropic.com/en/api)) |
| Kimi | Organization, project, key; projects share the organization's balance | Project ([admin guide](https://platform.kimi.ai/docs/guide/org-admin-api)) | Not found |
| Gemini | Billing account, Google Cloud project, key | Project, in AI Studio ([billing](https://ai.google.dev/gemini-api/docs/billing)) | Not found |
| DeepSeek | No official statement found | Not found | Not found |

Money is at the organization or billing account; keys are below it and can be exchanged. OpenAI is the only one found that also limits a single key.

## Part A: architecture (2027-01-02, base `origin/personal` 6db0e7a26c, no newer commits)

Authorities read in full: `design-principles.md`, `reality-check.md`, `ticket-scope.md`, `finding-the-cause.md`, `handoff.md`; repository `DESIGN.md`, `data_migration_guideline.md`; `TESTING.md` by section (layers, migrations, test vault, rerun rules).

| ID | Finding | Source | How established |
| --- | --- | --- | --- |
| A-01 | `OwnKeyrings` is the only writer of `vault.keyrings` and of every key's entry; index and entry in one transaction | `keyrings/own-keyrings.ts` | Read |
| A-02 | `vault.keyrings` had one form since its first release, v1.5.20-beta.5 (two commits, neither changed it); `vault.connection` too | `git log` of `keyring-index.ts`, `vault-connection-store.ts` | Read |
| A-03 | A record in a wrong form marks the **whole** vault CORRUPT for the session, MCP and application secrets too; a missing index is only `KEY_INDEX_MISSING` | `own-keyrings.ts` `readIndex`; `vault-entries.ts` `markCorrupt`, `requireOpen`; `vault-connection-store.ts` `read` | Read |
| A-04 | The released label migration writes through the **live** `OwnKeyrings.labelSavedKeys`, which will write the new form after this change. If its second step (old settings) had failed after the index was written, its next run would find no new record and label every key "Default" again, losing labels and added keys | `label-saved-keys-migration.ts`; `app-data-migration-registry.ts` `liveKeyringIndexWriter` | Read |
| A-05 | Prisma migrations run before the vault opens, app-data migrations after it; the standalone application host has the same order. Its `configure` command and `secrets:import` run Prisma migrations but no app-data migration | `server-runtime.ts` 113-203; `start-standalone-application-host.ts` 125-150; `standalone-application-configuration.ts`; `writable-vault-target.ts` | Read |
| A-06 | `20261223_token_usage_earlier_usage_rows` inserts without `key_id`, by raw SQL, and names no column that changes | `token-usage-earlier-usage-rows-migration.ts` `addRow` | Read |
| A-07 | `key_id` is written in two places and read in two; the daily table by raw SQL, the run table through Prisma | `token-usage-analytics-repository.ts` 48-54, `token-usage-analytics-record-codec.ts`, `token-usage-runtime-model-codec.ts` | Searched |
| A-08 | The identity digest of a usage row contains the payer's value, not the field's name, so rows go on under the same digest | `token-usage/domain/runtime-model.ts` `runtimeModelKey` | Read |
| A-09 | `key_id` of a live usage event is not stored with the conversation and not read by the web app | Search for `key_id`, `TOKEN_USAGE_UPDATED` | Searched |
| A-10 | Adding and filling the column on the released tables keeps every other value; 20,000 made-up daily rows in 10 ms | Script on `prisma/migrations/*`, `node:sqlite`, in memory | Run |
| A-11 | Every call paid by a vault key takes it from `RunKeys.keyFor`; a run keeps it in memory | Notes above; `run-keys.ts` | Read |
| A-12 | The evaluation instance reads view and resolve, and adds keys by the page's route | `evaluation-instance-model-access.ts`, `evaluation-instance-client.ts` 46 | Read |
| A-13 | The design's key pages differ from the app's in `VaultKeyField`, `VaultKeyList`, `VaultKeyNewRow`, `VaultKeysTab`, `VaultOptionKeys`, the store, the API and the types. `VaultManager` differs only for part B. `VaultOtherSecretsTab` and `VaultName` differ because the design repository is older, not by design | `diff` of the two worktrees | Compared |
| A-14 | The organization model on the real encrypted vault and database | `prototype/organization-model-prototype.test.ts.txt` | Run, 5 of 5 |
| A-15 | Two ways for a record to be unreadable: content the parser refuses leaves the vault `READY` and other secrets readable; an entry that can't be decrypted makes `VaultEntries.read` close the vault, for every reader and already today | `vault-entries.ts` 35-44, 61-65; `evidence/IMP-01-vault-health.txt` (implementation engineer) | Read; run |

Not looked at, on purpose: the founder's own vault and token data. The source shapes come from the released code (A-02) and from what it wrote in the prototype (A-14).

Supplements: `data-contract.md`; `prototype/`; the Product Team's design (requirements doc, Document Status).
