# Data Contract: Provider Organizations And Their Monthly Budgets (autobyteus-937)

- Package `spend-budget-per-key`, SR-016, 2027-01-02. Checked against `origin/personal` 6db0e7a26c.
- **The only data contract of this work, and complete.** The December plan for spend limits (`tickets/done/token-area-per-provider/spend-limits/`) is history.
- Two parts: **A** gives the Key Vault the true model, without a new function for budgets; **B** builds the budgets on it.

## 1. The Model

```text
Provider (Anthropic)
  └─ Provider organization ("Company")     who pays; has a lasting ID
       ├─ Key                              0 or 1; can expire, be removed, be exchanged
       ├─ Monthly budget                   0 or 1, for every month from a first month on
       ├─ Single-month budgets             0 or 1 for each month
       └─ Usage                            every call it paid, by day
```

Why: at the providers the money is the organization's, and keys come and go below it (investigation notes). Today one record is both, so budget and spending would hang on a secret.

| Word (for `GLOSSARY.md`) | Meaning |
| --- | --- |
| **Provider organization** | The owner's account at one provider, whose money a call spends. Where a provider has no organizations, such as DeepSeek, it is the account there, under the label the owner gives it. Every provider with a keyring can have several, and the owner chooses which one is in use. The page says "Organization". Not an Agent Org, and not an *account (agent runtime)*, which is a sign-in |
| **Label** | The owner's name for a provider organization, unique within its keyring. Today: the name of a key |
| **Key** | The secret with which AutoByteus calls the provider for an organization, with the facts that come with that secret |
| **Keyring** | The provider organizations for one purpose, such as the Anthropic API, and the one in use. Today: the labelled keys |
| **Monthly budget** | The most the owner wants this node to spend for one organization in each calendar month |
| **Single-month budget** | Replaces the monthly budget in one month only |
| **Budget** of a month | Its single-month budget, else the monthly budget. Not a *usage limit*, which a provider or a plan sets |
| **Spent** | The estimated cost, from AutoByteus's price lists, of the calls this node made for an organization in one month. Not the provider's invoice |
| **Left** | Budget minus spent. Not the provider's balance |
| **Stop when left** | Agents stop when this much is left. 0: when the budget is used up |
| **Month** | A calendar month in UTC, as in Token Statistics |

## 2. Part A, Stored: The Key Vault

### `vault.provider-organizations` (new; encrypted, one record; takes the place of `vault.keyrings`)

`{ keyrings: { <keyring>: { inUse, organizations[] } } }`

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `inUse` | ID of the organization new runs use, or `null` | Key Vault page | Every key request |
| `organizations[].id` | Lasting identity. Never changes, never used again | Vault, once | Usage, budgets, choices of connected nodes |
| `organizations[].label` | See Words | Key Vault page | Every screen |
| `organizations[].entryId` | The vault entry for its key's secret. Belongs to the organization, so a later key goes to the same place | Vault, once | Vault only; no answer names it |
| `organizations[].key` | `null` without a key, else the next two | Key Vault page | Key requests |
| `key.addedAt` | When this key was put in; `null` for one from before labels | Vault | The page; connected nodes, to notice a new key |
| `key.baseUrl`, `key.servingConfig` | Only Qwen; only Vertex AI Search: they come with the key | Key Vault page | Calls |

Lifecycle:

| Step | Result |
| --- | --- |
| Add an organization | Always with a key. The first of a keyring is put in use |
| Put in another key, or rename | Same ID; budget and spending stay |
| Put a key in, by adding or exchanging, while none is in use and no other organization of the keyring has one | It is put in use |
| Put in use | Only an organization with a key |
| **Remove the key** | The organization stays, with budget and spending, and stays in use. A running run keeps the key it has until it stops or the provider refuses it, as today. Every other key request is refused with `KEY_REMOVED` until there is a new key |
| Remove the organization | Only as its own, confirmed step. Gone from every list; if it was in use, none is. Its usage stays in Token Statistics, as today for a removed key. The same label later is a new organization |

One organization has one key at a time: AutoByteus needs only the one it calls with. Several keys could be added later without touching budgets or usage, because both already belong to the organization.

### `vault.connection` (changed name)

`keyChoices` becomes `organizationChoices`: for each keyring, the organization this connected node chose.

### Usage: `token_usage_analytics_daily_facets`, `token_usage_run_runtime_models` (new column)

`provider_organization_id` takes the place of `key_id`: who paid, or empty. The values are the same, because today's key IDs become the organizations' IDs.

## 3. Part B, Stored: Budgets, On The Node That Spends

### `provider_organization_monthly_budgets` (new): one row for each change

| Field | Meaning | Rule |
| --- | --- | --- |
| `provider_organization_id` | The organization | Primary key with `from_month` |
| `from_month` | First month it applies to, `2027-01`; it applies until a newer row | So a change in June does not change what January shows |
| `budget_usd` | The budget | Above 0. Empty: no monthly budget from this month on |
| `stop_when_left_usd` | Stop when left | 0 or more, below the budget. Empty exactly when `budget_usd` is |

### `provider_organization_single_month_budgets` (new): only months that differ

| Field | Meaning | Rule |
| --- | --- | --- |
| `provider_organization_id`, `month` | The organization and the one month | Primary key |
| `budget_usd` | The budget | Above 0 |
| `stop_when_left_usd` | Stop when left | 0 or more, below the budget |

### Rules

- **The budget of a month:** its single-month row; else the newest monthly row with `from_month` up to that month; else none, and no limit.
- Nothing is written when a month begins: no timer, no reset job.
- Changing the monthly budget leaves a single-month budget alone. Deleting a single-month budget gives the month the monthly one.
- The Budgets tab writes the monthly budget, always from the current month on; the Spending tab writes the current month's single-month budget. The tables refuse rows that break the rules.
- After an organization is removed its rows are not read again. They are not deleted: it can have been removed in another node's vault, which this node does not write to.

### What is calculated, never stored

| Fact | Source |
| --- | --- |
| Spent in a month | Sum of `estimated_api_total_cost` in `token_usage_analytics_daily_facets` for the organization, with `bucket_start` in that month |
| Tokens without a price | The same rows |
| The day counting began | `token_usage_analytics_coverage.billing_recorded_from` |
| Left, state | Budget and spent |

## 4. One Shape For An Organization's Month: `OrganizationSpend`

Made in one place on the server. The Budgets and Spending tabs, the check before a call, the card, the notice and Runtimes read it; no page calculates.

| Field | Meaning |
| --- | --- |
| `month` | `2027-01` |
| `spent_usd` | Spent in it |
| `budget` | `null`: no budget, no limit. Else: |
| `budget.budget_usd`, `budget.stop_when_left_usd` | As stored |
| `budget.left_usd` | Left. Can be below 0, because running calls finish |
| `budget.state` | `below`; `near` from 80 % of what may be spent (budget minus "stop when left"); `reached` |

Amounts are sent unrounded; only the page rounds.

## 5. Messages

### Part A: clean renames between page, server and connected nodes

| Today | New |
| --- | --- |
| Keyring summary `keys[]: { id, label, addedAt, baseUrl?, servingConfig? }` | `organizations[]: { id, label, key: null or { addedAt, baseUrl?, servingConfig? } }` |
| `/vault/keyrings/:keyring/keys/:keyId` | `/vault/keyrings/:keyring/organizations/:organizationId`, and `DELETE .../key` for the key alone |
| Shared vault read `{ keyId, label, addedAt, value, ... }` | `{ organizationId, label, addedAt, value, ... }` |
| Usage observation `key_id`; usage row `key: { id, label, state }` | `provider_organization_id`; `organization: { id, label, state }` |

`KeyProblem` keeps its fields: its `label` is already the name the owner gave. So saved conversations need no change. All nodes must run the same version (`DESIGN.md` rule 9).

### Part B: the Budgets and Spending tabs

One read for both. Budgets shows each organization's `monthly_budget`; Spending shows one month of `months[]`.

| Read | Meaning |
| --- | --- |
| `months[]` | Newest first, from the current month to the one in which counting began: `{ month, counts_from, unpriced_tokens }`; `counts_from` only for that first one, December 2026 |
| `organizations[]` | Every organization of a cloud model provider, used or not: `{ id, keyring, label, monthly_budget, single_month_budget, months[] }`; `keyring` as everywhere, such as `provider.anthropic.api-key`, and the page shows its provider name |
| `.monthly_budget`, `.single_month_budget` | What is set now, for every month (Budgets) and for the current one (the form in Spending). Each `null` or `{ budget_usd, stop_when_left_usd }` |
| `.months[]` | An `OrganizationSpend` for each month |

| Save | With both amounts empty |
| --- | --- |
| Monthly: `{ organization_id, budget_usd, stop_when_left_usd }`, from the month on in which the server receives it. It names no month, because the page shows none | No monthly budget from this month on |
| Single month: `{ organization_id, month, budget_usd, stop_when_left_usd }` | The month has the monthly budget again |

The page sends the amounts it shows: with "stop when left" empty, the gray monthly amount for a single month, and 0 for every month.

Refused, and nothing saved: `BUDGET_INVALID`, `STOP_AMOUNT_INVALID`, `ORGANIZATION_NOT_FOUND`, `MONTH_ENDED` (only a single month: the page was still open from the month before).

### Part B: the stop

The failed turn carries the existing `key_problem` (why a run has no usable key) with a new reason, `BUDGET_REACHED`, and `spend`, an `OrganizationSpend`. It travels the existing way: the card in every window, a refused start, the DeepSeek Harness row in Agent Runtimes. It is also a usage limit (`error_kind: usage_limit`), so Model Routing acts as for any other limit.

### Part B: the notice near the stop

`{ keyring, label, spend }`, with `keyring` and `label` as in `key_problem`, so its link opens the right row. Once, in each running conversation that uses the organization. The call that crosses 80 % sends it, so nothing has to remember it.

### The provider's own refusal, on AutoByteus's runtime

When the provider says that balance, quota or a spend limit is used up, the failed turn gets `error_kind: usage_limit` and names who refused in exactly one way: `key_problem` with the new reason `PROVIDER_LIMIT_REACHED`, or `limit_provider` (the provider's name) when no organization of the Key Vault paid.

| Provider answer | Result |
| --- | --- |
| Kimi `exceeded_current_quota_error` | Usage limit |
| Anthropic 400 "specified API usage limits", "credit balance is too low" | Usage limit |
| Anthropic 429 monthly tier limit, without `retry-after` | Usage limit |
| Kimi `rate_limit_reached_error`, any 429 with `retry-after`, 5xx, 529, anything unclear | Ordinary error, as today |

### Runtimes and `list_available_agent_runtimes`

| Field | On | Meaning |
| --- | --- | --- |
| `spend` (new) | DeepSeek Harness, AutoByteus provider | The `OrganizationSpend` of this month for the organization in use |
| `blocked` (changed) | Model, AutoByteus provider | A list with one entry for each limit that blocks; absent when none does |

| Entry of `blocked` | `source` | `by` | `until` |
| --- | --- | --- | --- |
| The owner's budget | `your_budget` | Absent | The first of the next month |
| The provider's limit | `provider` | The limit's name or the provider's reason, as today | When known, else empty; also from Anthropic's spend limit answer |

- The model runs again when every entry is gone. The server works that out once.
- `spend` and `your_budget` come from the current budget, spending and organization in use, never from a kept provider reading. The page reads again after any change of these.
- The page shows the organization's label. The tool does not, because an agent cannot choose one.

### When Model Routing switched

The stored reason of the switch keeps its date (`resetAt`; for a budget the first of the next month) and gets `limit: { source: your_budget | provider, provider }`. The problem of a run that could not go on gets the same. Without it, as in older records, the text stays as today.

### The date on a card

| The turn failed on | Date |
| --- | --- |
| The budget | The first of the month after `spend.month` |
| The provider's limit, own runtime or DeepSeek Harness | Read live from the `provider` entry; none when there is none |
| Another runtime's limit | Read live, as today |

While a date is being read, the card gives no advice yet.

### The outcome of a turn

`failed` follows `TURN_FAILED`. A later `TURN_COMPLETED` of the same turn does not change it.

## 6. Rules

- **The check has one place:** where a call gets its key (`RunKeys.keyFor`), before a key the run already holds is given out. Calls outside a run (images, speech, video) and calls a relay node makes for others are checked where they get theirs.
- After a stop, by the budget or by the provider, the run lets go of the key. A continued run takes the organization then in use, so another one helps at once.
- Calls already running finish and are counted. A budget can be exceeded by them: one call per agent.
- **Covered:** AutoByteus's own runtime and DeepSeek Harness. The other runtimes use their own sign-in.
- **Not counted, and the page says so:** images, speech, video, tokens without a price, other nodes that use the same organization, nodes that call through this one. At the stop, all but other nodes' own calls are refused too.
- No secret, account data or provider text leaves the vault in any record or message here. Applications get the provider's name only.

## 7. Existing Data

The conversion only adds. What is stored today stays as it is and is the backup; current code no longer reads it.

| Data | What is added | The original |
| --- | --- | --- |
| `vault.keyrings` | The record `vault.provider-organizations`: each key becomes an organization with that key. IDs, labels, entries, dates, addresses, in use: the same | Stays, unchanged |
| `vault.connection` | The field `organizationChoices`, a copy of `keyChoices` | `keyChoices` stays in the record until the connection is next saved: by the owner, or by the page when the sharing node has a new name. `organizationChoices` holds the same map |
| The secrets | Nothing. None is read or written | The same entries |
| `key_id` in two usage tables | The column `provider_organization_id` with the same values | The column and every row stay, unchanged |
| Budget tables (part B) | New and empty | - |
| Saved conversations | Nothing | - |

- Needed, not cosmetic: the names would say "key" for what is the payer (`DESIGN.md` rule 10), and a key could not go while its organization stays.
- The founder approved it on 2027-01-02, with a backup first (DEC-111).
- The two vault records are written in one step: both or none. If that fails, the vault page says that it can't be read, and not that it is empty; the app opens and the next start tries again. Other secrets go on working, unless a stored entry can't be decrypted: then the vault closes as a whole, as today.
- `20261220_label_saved_keys` (labels for keys from before labels) runs first and still writes `vault.keyrings`, with its own frozen copy of that form.
- The sharing node, every connected node and the test vault update together.

## 8. Example

Monthly budget $100, stop with $4 left. January got $300 and $3. In February the expired key was removed; the new one is not in yet.

```json
{ "keyrings": { "provider.anthropic.api-key": { "inUse": "3f9c0a1b2c4d", "organizations": [
    { "id": "3f9c0a1b2c4d", "label": "Company", "entryId": "provider.anthropic.api-key", "key": null },
    { "id": "a41be07d5510", "label": "Private", "entryId": "provider.anthropic.api-key.a41be07d5510", "key": { "addedAt": "2026-12-26T09:00:00.000Z" } } ] } } }
```

```json
{ "months": [
    { "month": "2027-02", "counts_from": null, "unpriced_tokens": 0 },
    { "month": "2027-01", "counts_from": null, "unpriced_tokens": 0 },
    { "month": "2026-12", "counts_from": "2026-12-25", "unpriced_tokens": 0 } ],
  "organizations": [ { "id": "3f9c0a1b2c4d", "keyring": "provider.anthropic.api-key", "label": "Company",
    "monthly_budget": { "budget_usd": 100, "stop_when_left_usd": 4 }, "single_month_budget": null, "months": [
    { "month": "2027-02", "spent_usd": 10, "budget": { "budget_usd": 100, "stop_when_left_usd": 4, "left_usd": 90, "state": "below" } },
    { "month": "2027-01", "spent_usd": 297, "budget": { "budget_usd": 300, "stop_when_left_usd": 3, "left_usd": 3, "state": "reached" } },
    { "month": "2026-12", "spent_usd": 12.4, "budget": null } ] } ] }
```

## 9. Checked Against The Design Principles (2027-01-02)

Read again for this check: the team's `design-principles.md` (3, 4, 9, 10, 12, 14), `DESIGN.md` rules 8, 9, 10, 13 and the migration guideline.

| Principle | Question | Result |
| --- | --- | --- |
| 3 Identities and relationships | What identifies each record, who refers to whom, how many? | Found: one record was payer and secret. Now the organization has the lasting ID; the key is its part; budgets and usage refer to the organization |
| 3 Lifecycle | Does each thing have its own begin and end? | Found: removing a key ended budget and spending. Now removing a key and removing an organization are two steps |
| 3 Readers | Is there a field nothing reads? | Found: `set_in_month`, and a list of removed keys planned earlier today. Both gone |
| 9 One word, one meaning | Same word for the same thing everywhere? | Found: `name` beside the existing `label`; `budget_usd` beside `amount_usd`; "monthly" and "month" budget tables too alike; `provider` for what is a keyring; `key_id` for a payer. Corrected. "Organization" is kept apart from Agent Org and runtime account |
| 10 One owner for each fact | Is a fact kept twice? | Found: the secret's entry hung on the key; a later import would have made a second organization. Now on the organization. The switch's date stays once, in `resetAt` |
| 12 Clear identity | Does an ID ever mean two things? | No: `provider_organization_id` in tables, `organization_id` in the budget and vault messages, where no other organization exists |
| 14 Tight structures | One shape for one thing, no state that means nothing? | Found: five shapes for a month, now one; "no budget" said twice, now once; rows such as "no budget, stop at $4", now refused |
| 4 Existing data | Is each change needed, and is every value kept? | Section 7. No amount and no ID changes |

Where the model is simpler than reality, on purpose:

- Projects or workspaces below an organization are not modelled. Who limits two projects separately makes two entries.
- Gemini's two ways (AI Studio, Vertex Express) are two keyrings, so one Google account can be there twice with two budgets.
- A budget is for one node. Two nodes that use the same organization each have their own budget and count only their own spending.
- Two entries of one organization are not added up. AutoByteus can't tell for every provider; only Anthropic and OpenAI were found to name the organization in their answers.

## 10. Validation

`prototype/monthly-budget-prototype.mjs`: the server's own SQL migrations, in memory, made-up usage. 15 of 15 pass.

| Case | Result |
| --- | --- |
| B1 $100, stop with $4 left | Stops at $96 |
| B2 $300, stop with $3 left, in the same month | Goes on, stops at $297 |
| B3 A month begins after a stop | $0.00 and free again, nothing written |
| B4 February set to $104 | January unchanged |
| B5 No budget, and a budget removed | No limit from then on; earlier months unchanged |
| B6 Other organizations, subscription, no price | Not counted |
| B7 January gets $300 after a stop at $96 | Goes on; February has $100 again, nothing written |
| B8 Nine kinds of meaningless rows | Refused by the tables |
| B9 The sum before each call, 218,700 daily rows | Under 1 ms; no new index needed |
| B10 The monthly budget changes while January has its own | January keeps its own, February follows |
| B11 January's single-month budget taken away | January has the monthly budget |
| B12 Only January has a budget | February has no limit |
| O1 Today's record converted | Every ID, label, entry, date and address kept |
| O2 Expired key removed, new one put in | Same organization, budget and spending; still in use; an import finds it |
| O3 The new column added and filled on the released tables, 20,000 made-up daily rows | Every payer copied; no other value changed; 10 ms |

`prototype/organization-model-prototype.test.ts.txt`: the real encrypted Key Vault and the server's complete database together, temporary, with invented keys. Today's code writes the vault, then it is converted. 5 of 5 pass (2027-01-02).

| Case | Result |
| --- | --- |
| R1 A real vault converted | Every label, choice, address and secret the same; no secret written again |
| R2 Usage from before the update | Belongs to the converted organization |
| R3 Expired key removed, later a new one | Refused in between (`KEY_REMOVED`); then budget, spending and choice as before |
| R4 Two accounts of one provider, also of DeepSeek | Own keys, budgets and spending; one's stop or raise does not touch the other |
| R5 An organization removed, the same label added later | Its secret is gone, its usage stays, the later one is new |

After every change of the vault this was checked: an ID is one organization; a secret's place belongs to one organization; a secret exists exactly when there is a key; "in use" always leads to an organization; a label is unique in its keyring.

Read in the code, not run: every call paid by a key asks `RunKeys.keyFor`; an unknown `key_problem` reason is ignored by a window that does not know it. For the build: a connected node, the messages of section 5, the migration's failure and repeat, DeepSeek Harness after a stop.
