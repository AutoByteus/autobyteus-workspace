# Requirements: Provider Organizations And Their Monthly Budgets (autobyteus-937)

## Document Status

- Status: `Approved`, SR-016, 2027-01-02. **Part A is built now, as Task autobyteus-1097. Part B is a later Task and must not be built here.**
- Package: `spend-budget-per-key`. Requested by: the founder, in the Solution Designer's conversation; Task made by `/project_task_manager`
- Approved by: the founder, 2027-01-02: "now you will review the UI validates the logical consistencies, whether your data model actually can drive the business correctly ... if you don't find any problem, it's one automatic approval from my side. And then you can start your task." He was told twice that this is taken as a yes to the pages, to converting the saved Key Vault and the usage column with a backup first, and to building it, and to say so if he does not want the conversion. The review ended with nothing open (SR-015, SR-016).
- Supplement: `data-contract.md` (the one data contract, SR-016)
- Pages: the Product Team's design, branch `design/spend-budgets-937`, commit 84640455, worktree `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/spend-budgets-937`
- Basis of part B for what is not repeated here (UC-014 to UC-019): `tickets/done/token-area-per-provider/spend-limits/requirements-doc.md`

## Problem And Desired Outcome

- Problem: AutoByteus stores one record that is both the account that pays and the secret. When a key expires, its label, its "in use" and everything that hangs on it goes with it. At the providers the money is the organization's, and keys come and go.
- Outcome of part A: the Key Vault holds organizations, each with at most one key. A key can be exchanged or removed without losing anything. Today's vault and usage carry over by themselves.
- Success: AC-110, AC-114 to AC-122 pass.

## Use Cases

### Part A

| ID | Kind | Trigger and steps | Outcome | Refusals | Status | Current behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-022 | Operational | The first start after the update | Today's keys are organizations with a key; every choice, label, address and past usage as before | The conversion fails: the vault page says it can't be read, Migrations shows the failure, the app opens, nothing is lost, the next start tries again | New | `OwnKeyrings`, `vault.keyrings` | Normal |
| UC-023 | User | API keys: a key has expired. He types a new one over it and saves; or he removes the key and enters a new one later | Same organization, label and past usage; in use as before | Without a key, calls are refused and the card says why. Qwen: the new key is tested first and refused as today | Changed | Exchange works; removing the key removes the label and the choice (`own-keyrings.ts` `remove`) | Normal |
| UC-024 | User | API keys: an organization without a key, Remove | Asked first; gone from the lists; its past usage stays in Token Statistics as "removed organization" | Already gone: says so | Changed | Removing a key does this | Normal |
| UC-025 | User | API keys: Add organization, name and key, Save | It is in the list; the first one of a provider is in use | Empty or taken name; no key; Qwen test refused | Changed | Add key | Normal |
| UC-026 | User | API keys: Use in another organization's row | New runs use it; running ones keep theirs | One without a key can't be chosen | Changed | Use | Normal |
| UC-027 | User | API keys: click the name, type another | Only the name changes | Empty or taken name | Changed | Rename | Normal |
| UC-028 | System | A run asks for its key | It gets the key of the organization in use and keeps it until it stops or the provider refuses it; usage names the organization | `NO_KEY_IN_USE`, `KEY_REMOVED` (the organization has no key), `KEY_REJECTED_BY_PROVIDER` | Changed | `RunKeys`, `NodeKeyrings` | Normal |
| UC-029 | User | A node that uses another node's vault: sees its organizations, chooses one | As today, by organization; one without a key shows "No key" | The existing connection problems; the chosen organization or its key was removed there | Changed | `SharedVaultClient`, `VaultSharing` | Normal |
| UC-030 | User | Token tab and Token Statistics | Rows name the organization that paid; grouping by organization | Removed; name not available now | Changed | The same with "key" | Normal |
| UC-031 | Operational | `pnpm secrets:import` into an application's vault | The key goes to the organization that has the provider's fixed entry, or to a new one, "Default" | As today | Changed | `importSavedKeys` | Normal |
| UC-032 | System | An evaluation instance starts | It gets the keys in use | A key that can't be read is named | Passing through | `evaluation-instance-model-access.ts` | Normal |
| UC-033 | Operational | The first start after an update from before labels (before v1.5.20), or a new installation | Labelled first, then converted | As UC-022 | Passing through | `20261220_label_saved_keys` | Normal |

### Part B (not built here)

| ID | Actor and trigger | Outcome | Refusals |
| --- | --- | --- | --- |
| UC-010 | The owner sets an organization's monthly budget, and how much should be left when agents stop | Every month has it, from this one on | Amount invalid; "stop when left" not below the budget |
| UC-013 | He pays in more and gives this month its own budget | Stopped conversations can go on; next month has the monthly budget again | As UC-010; the month has ended |
| UC-011 | Spending nears the stop | One warning in the conversations that use the organization | - |
| UC-012 | The stop is reached | No new call; running calls finish; the card names the organization, the month's budget and what is left | - |
| UC-020 | A new month begins | $0.00 spent, the monthly budget applies, stopped conversations can go on; nobody does anything | - |
| UC-021 | The owner looks at an earlier month | What each organization spent, and its budget then | December 2026 counts from the day of the update, and says so |

### Rejected Scenarios (part A)

| Scenario | Why it is not a use case |
| --- | --- |
| A node of this version with a sharing node of an older one | `DESIGN.md` rule 9: all nodes run the same version |
| Going back to an older AutoByteus after the update | Not supported. It would still find its own records, without later changes |
| `secrets:import` of this version into a vault that no start of this version has converted yet | A developer's command run in an unusual order. A key of an existing entry is taken over; a key for a provider whose first entry was removed stays unused, and importing again with `--overwrite` after the start puts it in |
| Several keys for one organization | DEC-110 |

## Scope Guardrail

- **In scope:** UC-022 to UC-031, and what they need on server, pages, connected nodes, usage records, tests and documents.
- **Out of scope:** part B: budgets, spending, the tabs Budgets and Spending, new stop reasons, recognizing provider limits. Also: reading a provider's balance; projects or workspaces below an organization; adding up two entries of one organization; deleting the originals of the conversion (follow-up FU-001).
- **Preserved:** the button to add is always there, each click opens one more row, and open rows keep what was typed, also when Remove is clicked (the founder, autobyteus-912, REQ-001, REQ-002); secrets are never shown, logged or put into a message except to a trusted connected node; a running run keeps its key; sharing, connecting, Gemini's modes, the search services, custom providers, other secrets, subscriptions; saved conversations; every amount.
- **Prerequisites:** none.
- **Review authority:** a proposal outside this section is a follow-up.

## Requirements

| ID | Part | Requirement | Use cases |
| --- | --- | --- | --- |
| REQ-108 | A | A key can be removed or exchanged without touching its organization: label, past usage and "in use" stay (in part B also budget and spending). Removing the organization is its own, confirmed step | UC-023, 024 |
| REQ-109 | A | Today's keys become organizations by themselves; the owner does nothing, and no label, choice, address, amount or date changes. What is stored today stays unchanged as the backup | UC-022, 033 |
| REQ-111 | A | An organization has a lasting ID, a label unique at its provider, and at most one key. It is always added with a key. The first key entered while none is in use, and no other organization there has one, puts its organization in use | UC-025, 026, 027, 031 |
| REQ-112 | A | Without a key in the organization in use, a new key request is refused, and the message names provider, organization and what to do. A run that holds the key goes on | UC-028, 029 |
| REQ-113 | A | The API keys page is the approved design, without anything of budgets. The pages and messages say "organization" where the payer is meant and "key" where the secret is meant, in English and Chinese | UC-023 to 030 |
| REQ-114 | A | Usage names the organization, also for usage from before the update | UC-030 |
| REQ-101 | B | One monthly budget per provider organization, for calendar months in UTC, changeable at any time. Every month takes it over. No budget: no limit | UC-010, 020 |
| REQ-107 | B | The current month can get its own budget and "stop when left", for that month only. Taken away, the month has the monthly budget | UC-013 |
| REQ-102 | B | "Stop when left" goes with each budget. Left empty: 0 for the monthly budget; the monthly amount, shown in gray, for a single month | UC-010, 013 |
| REQ-103 | B | Spent starts at $0.00 on the first of the month without anyone doing anything | UC-020 |
| REQ-110 | B | The monthly budget has one place, the Budgets tab, which shows no month. The Spending tab shows one month and changes only the current month's own budget | UC-010, 013 |
| REQ-104 | B | The Spending tab shows budget, spent and left without the owner doing sums | UC-010 |
| REQ-105 | B | It shows every month since counting began. A later change never changes an earlier month | UC-021 |
| REQ-106 | B | The warning comes at 80 % of what may be spent | UC-011 |

## Acceptance Criteria

### Part A

| ID | Requirement | Given and when | Then | Proof |
| --- | --- | --- | --- | --- |
| AC-110 | REQ-109 | The update runs on a vault with several keys, one in use, one Qwen key with its address, and on a connected node with its own choice; with stored usage | All as before; every key works; a second start changes nothing; the originals are unchanged | Built server on invented data of the released form, with that release's migration ledger |
| AC-114 | REQ-109 | The vault is healthy, but the conversion can't write, or a record's decrypted content is not in the form it knows | No half conversion; the page says the vault can't be read; the app and other secrets work; after the cause is gone the next start converts. A stored entry that can't be decrypted is another case and stays as today: the vault protects itself and closes, other secrets included; the app opens, the page says so, nothing is changed (DEC-114) | Migration tests; one start of the built server |
| AC-115 | REQ-109 | A vault from before labels; one whose labelling stopped halfway; a new installation | The same result as AC-110, or an empty vault that takes a first key | Migration tests |
| AC-116 | REQ-108, 112 | The key of "Company", in use, is removed | The row stays with "No key" and "In use"; a new run is refused, naming Anthropic and "Company"; a running run finishes its turn and goes on; later a new key is entered: in use, same ID, its past usage still under "Company" | Server E2E, browser probe |
| AC-117 | REQ-108 | A new key is typed over the old one and saved | One save, no extra step; a run started after it uses the new key | Server E2E, browser probe |
| AC-111 | REQ-108 | "Private", without a key, is removed | Asked first; gone from the lists; its past usage is in Token Statistics as "removed organization"; added again under the same name it is a new one | Server E2E, browser probe |
| AC-118 | REQ-111 | Add with a name already used, in other case or spacing; without a name; without a key | Refused in place, nothing saved | Server and page tests |
| AC-119 | REQ-111 | None is in use and no other one has a key; a key is entered | It is in use. With another one that has a key, none is put in use by itself | Server tests |
| AC-120 | REQ-112 | On a connected node: the key of the chosen organization is removed there, later put in again | "No key" and a refusal with the organization's name; then it works, without a new choice | Two built nodes |
| AC-121 | REQ-113 | The API keys tab in English and Chinese, wide and 390 px, with one organization and with two | As the design's pictures, but with "Add organization" always there (autobyteus-912), which the pictures up to f510d2c0 leave out while a row is open; no tab Budgets or Spending and no word of budgets | Browser probe, compared with the design |
| AC-122 | REQ-114 | Token tab and Token Statistics with usage from before and after the update | Each row names the organization; grouped by organization the two are one group | Server and page tests, browser probe |

### Part B (not built here)

| ID | Requirement | Given and when | Then |
| --- | --- | --- | --- |
| AC-109 | REQ-108 | "Company" has $100 and $61.40 spent; its expired key is removed, later a new one is put in | In between the row stays and calls are refused; then they go on, with $100 and $61.40 |
| AC-101 | REQ-101, 102 | $100, stop when $4 left; $96 spent | No new call; left $4.00 |
| AC-102 | REQ-107 | Then January gets its own $300, stop when $3 left | Calls go on without a restart; left $204.00; stop at $297 |
| AC-107 | REQ-107, 103 | Then February begins (UTC) | $0.00 spent of $100, stop when $4 left; nobody did anything |
| AC-108 | REQ-107 | January has its own $300; the monthly budget is set to $120 | January keeps $300, February has $120 |
| AC-112 | REQ-110 | In Budgets "Company" is set to $120; January has its own $300 | Budgets shows $120, Spending $300 for January, and a short message says that January keeps its own |
| AC-113 | REQ-110 | Only January has a budget of its own, no monthly one | February has no limit; Budgets shows "No limit" |
| AC-104 | REQ-105 | The monthly budget is set to $150 in June | January to May show what they had |
| AC-105 | REQ-105 | He opens December 2026 | Its spending, and the day counting began |
| AC-106 | REQ-102 | "Stop when left" $100 with a budget of $100 | Refused in place, nothing saved |

## Quality (part A)

| ID | Requirement |
| --- | --- |
| QR-101 | No key, access key or vault content in a log, migration record, error, test output, picture or commit. Tests use invented data and keys; a live check uses the test vault only |
| QR-102 | The conversion reads no secret of a provider |
| QR-103 | Nobody is locked out: a failed conversion stops neither the start nor work that needs no vault key |

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-101 | Monthly budget that starts again by itself; earlier months visible. Replaces DEC-011 and DEC-026 | Founder, 2027-01-01/02: "we automatically do a monthly reset for the user"; "I can also see my spend from previous months" | Decided |
| DEC-102, DEC-106 | One monthly budget; every month takes it over, and a month can have its own | Founder, 2027-01-02: "there's a global monthly budget, and that value ... is carried to every month. And then I can update the every month budget individually" | Decided |
| DEC-108 | The model follows reality: a provider has organizations, a key belongs to one, and budget and spending belong to the organization. Where a provider has none, such as DeepSeek, it is the account there | Founder, 2027-01-02: "the budget should not be bonded to the key"; "the key ... belongs to that specific organization"; for DeepSeek "a virtual organization"; "refactor our data modeling ... to reflect the true data modeling" | Decided |
| DEC-111 | Converting the Key Vault's record and the usage column, with a backup first; no value changes | Founder, 2027-01-02 (Document Status) | Decided |
| DEC-114 | AC-114 is about a healthy vault. An entry that can't be decrypted closes the whole vault, as before this ticket: it may be damage or tampering, and the conversion is no reason to weaken that protection. Today the first use of a key or the first look at the page closes it; with the conversion it is the start | Solution Designer, 2027-01-02 (IMP-F-001) | Decided, he is told |
| DEC-113 | The backup is the original itself: the conversion only adds the new form beside it. Safer than a copy made first, and no secret is copied. The column is therefore added and filled, not renamed | Solution Designer | Decided, he is told |
| DEC-103 | Months are UTC, as in Token Statistics; in Germany a month starts at 1 or 2 am | Solution Designer | Decided |
| DEC-104 | Money left over is not added to the next month: the provider knows the true balance | Solution Designer | Decided, he is told |
| DEC-105 | The phone's card offers Switch model and says when calls are free again, not Change budget: the phone has no Key Vault | Solution Designer | Decided, he is told |
| DEC-107 | Withdrawn: one form with "Every month / Only January" inside the view of one month. Replaced by DEC-112 | Solution Designer | Withdrawn |
| DEC-112 | A tab "Budgets" for every organization's monthly budget; Spending changes only the current month | Founder, 2027-01-02: "Is there a global monthly budget UI"; "I think your idea is better there" | Decided |
| DEC-109 | Only the current month can get its own budget | Solution Designer | Decided, he is told |
| DEC-110 | One organization has one key at a time. Several can be added later without touching budgets or usage | Solution Designer | Decided, he is told |

## Readiness

No open question for part A. The founder can still change the pages; a change before delivery comes back to the Solution Designer.
