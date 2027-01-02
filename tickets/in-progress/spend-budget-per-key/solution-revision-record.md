# Solution Revision Record: spend-budget-per-key (autobyteus-937)

## SR-001 (2027-01-02): monthly budget instead of one total

- Trigger: the founder's words of 2027-01-01/02. Prior: the December plan, SR-016 of `token-area-per-provider`.
- Changed: UC-010 to UC-013; new UC-020, UC-021; REQ-101 to 106; AC-101 to 106; DEC-101 to 104; contract C-7, C-8 and parts of C-9, C-10.
- Approval: direction from the founder; DEC-102 open; requirements are Draft.
- Design: data contract validated (7 of 7). UI requested from the Product Team. No design spec yet, no review, nothing built.

## SR-002 (2027-01-02): name of the new table, and the start of a month

- The founder chose the table's name: `api_key_budgets` (was `key_budgets`). Its columns are unchanged.
- DEC-102: I told him that the recommendation applies (last month's budget stays in force until he changes it) and that he can change it when he sees the pages. He did not object; he confirms or changes it with the pages.
- He looks at the UI only after my review of its logic and cleanliness has passed.

## SR-003 (2027-01-02): first review of the UI (design/spend-budgets-937, cbf4ac82)

- Checked by me in the browser with made-up data: January, December, February; $100/$4 to $300/$3; $104 in February with January unchanged; refused inputs; stopped card, Change budget and back, Continue after a raise and in February; automatic switch; the 80 % notice; Agent Runtimes; Model Routing, Runtimes; 390 px; phone card (text); day of the update, loading, not readable. Chinese: texts read only.
- Result: logic correct. Two findings sent back: UI-F-001 the notice does not say at what amount agents stop; UI-F-002 on Model Routing, Runtimes, "left" of the budget stands beside the provider's balance and can be taken for it.
- Contract: `left_usd` added to BUDGET_REACHED and to the notice, so the page does not calculate it. DEC-105 added.

## SR-004 (2027-01-02): second review of the UI (3ec2b15b)

- UI-F-001 and UI-F-002 corrected and checked in the browser: the notice says "stops at $5"; Runtimes shows no "left" beside the balance; `left_usd` is read, not calculated. Stopped card, Change budget and the Spending page checked again.
- Result: my review passed. Next: the founder looks. Nothing is approved for building.

## SR-005 (2027-01-02): one complete data contract, checked against the design principles

- Trigger: the founder asked whether the model is clean by the design principles, and for one data contract file.
- `data-contract.md` is now complete; the December contract is history. Its section 8 lists the eight corrections, most of all one shape `KeySpend` instead of five.
- Intended behavior and pages: unchanged. The Product Team's made-up data uses other field names and the older shapes; they are told with his decision on the pages.
- Prototype: 9 of 9 (B8 found that the first form of the table's own check let an empty budget with a stop amount pass; corrected).

## SR-006 (2027-01-02): no "same as December" on the page

- The founder, looking at the Spending page: "I think this makes the UI not clean ... we don't need this." The line under a carried-over budget goes (UI-F-003, sent to the Product Team). It was its field's only reader, so `set_in_month` leaves `KeySpend`. Stored data unchanged; prototype run again.
- DEC-102 stays as it was: his words were about the line.
- UI-F-003 done in 72ad52c3 and checked by me in the browser: January at 400 px, February at 1300 px; code and both languages read. Nothing stands in its place; amounts stay aligned. My review passed again; the founder looks next.

## SR-007 (2027-01-02): the budget belongs to the key, the months take it over

- Trigger: the founder's feeling that there is one monthly budget for each key whose value goes to the single months. Checked: that is what the stored data does, but two names said otherwise: the column `month` (now `from_month`) and the form's label "Budget for January 2027" (to become "Monthly budget", UI-F-004, sent with his answer to DEC-106).
- DEC-102 decided by his words. DEC-106 new and open: a raise in January also applies to February.
- Prototype: 11 of 11 (B10, B11 new).

## SR-008 (2027-01-02): a monthly budget, and a month can have its own

- Trigger: the founder: "a global monthly budget, and that value is carried to every month. And then I can update every month budget individually", and "for every account ... two API keys".
- New: table `api_key_month_budgets`, `monthly_budget` and `own_budget` in the Spending answer, `MONTH_ENDED`; REQ-107, AC-107, AC-108, DEC-106 decided, DEC-107 to 109. My recommendation in SR-007 (a raise stays) is dropped.
- Prototype: 12 of 12. Page: the form (UI-F-004), sent to the Product Team.

## SR-009 (2027-01-02): a key that is updated, or removed and added again

- Trigger: the founder's question. Read in `own-keyrings.ts`: an update keeps the key's ID, adding always makes a new one. The contract now says what that means for budgets; the tables are unchanged.
- The page can replace a key's value in its row (`VaultKeyField.vue`: click the dots, paste, Save), which goes through the same update. So exchanging a key at the provider keeps budget and spent.
- Open (DEC-110, founder): one sentence in the remove question when the key has a budget, because a key added again has no limit.

## SR-010 (2027-01-02): the budget belongs to the label, not to the secret

- Trigger: the founder: an expired key is removed and a new one added, and the budget must stay; providers use organizations that keys belong to. Checked with five providers (investigation notes): right for four, DeepSeek not found.
- Chosen: the label is the owner's name for his organization at the provider. The Key Vault remembers the ID of a removed label and gives it again (REQ-108, AC-109, DEC-108).
- Left out: budgets stored by label (lost with a rename, and spending is recorded by ID); a separate record "organization" with several keys (one more thing to manage; only needed when one organization has two keys in AutoByteus); reading the organization from answers (two of five providers, and only after a call).
- The budget tables are unchanged. DEC-110 (a warning when removing) is no longer needed.
- Read in the code (`keyring-index.ts`, `own-keyrings.ts`, `node-keyrings.ts`), not run.

## SR-011 (2027-01-02): provider organizations

- Trigger: the founder: keys belong to an organization; for DeepSeek a virtual one; refactor the data model so that it reflects reality, and check it against the design principles.
- New: part A (the Key Vault's record with organizations, the renamed usage columns, the changed messages), UC-022 to 024, REQ-108, REQ-109, AC-109 to 111, DEC-110, DEC-111. SR-010's list of removed labels is dropped: the organization stays by itself when its key goes.
- Budget tables renamed: `provider_organization_monthly_budgets`, `provider_organization_single_month_budgets`.
- Checked against the principles (contract, section 9), which corrected the first draft in three places: `label` stays instead of a second word `name`; the vault entry belongs to the organization; clearer table names.
- Prototype: 15 of 15.
- UI-F-004 (the budget form, 450e3e1d) reviewed by me in the browser, wide, English: raise for January, February, monthly change with January's own kept, first budget. Passed. REQ-102 changed to the form's rule for an empty "stop when left".
- Sent to the Product Team: UI-F-005, the Key Vault page with organizations.
- The founder confirmed (2027-01-02): organizations are a function of AutoByteus for every provider, also where the provider has none, so that he can use different accounts. The contract says so. DEC-111 is not answered by this.
- Validated with the real Key Vault code and the complete database (R1 to R5, 5 of 5), on the founder's question whether the model works. Nothing in the model had to change. Named more clearly: a budget is for one node.

## SR-012 (2027-01-02): the Key Vault page reviewed (UI-F-005, 4ef146d4)

- Checked by me in the browser with made-up data, English: two organizations, one (Kimi), key removed and put in again (budget and $61.40 stay, still in use), an organization removed, adding one, the card of a conversation without a key; the API keys tab at 390 px. Chinese: texts read only. Connected node, Token Statistics, Qwen and Gemini: checked by the Product Team, not by me.
- Result: passed. Answers to its four points: (1) a running run keeps its key, as today (`run-keys.ts`), so the page's sentence is right and the contract was too strict; (2) agreed: with none in use, the only organization with a key is put in use; (3) the card's words fit both cases; (4) the question about removing an organization stays short.
- Next: the founder looks.

## SR-013 (2027-01-02): the founder looked; no "Change" in the key field (UI-F-006)

- The founder: "why we have a change button? It was so weird. Earlier our UI is cleaner ... just copy paste and save."
- The app has no such word today. The Product Team added it in 4ef146d4 to make the way to a new key visible, and my review let it pass.
- Sent to the Product Team: `VaultSecretInput.vue` back to the app's file, the unused text removed. Click the dots, paste, Save, as today. Nothing in the data model changes.
- UI-F-006 done (40f83cfa) and checked by me in the browser on Anthropic: click, type, Esc, Save; no "Change" left in Anthropic, Kimi or Others; `VaultSecretInput.vue` is identical to the app's. Saving in Kimi and Others, and 390 px: checked by the Product Team. Compared with the app, the API keys tab now adds only what organizations need, and two column headings from two organizations on.

## SR-014 (2027-01-02): the monthly budget gets its own place (UI-F-007, open)

- The founder's rule for what follows: I review the UI for logic and check that the data model can drive it; problems go to the Product Team; "if you don't find any problem, it's one automatic approval from my side. And then you can start your task." Then, looking at Spending: "the budget seems to be a per month budget, kind of really confusing. Is there a global monthly budget UI".
- Cause: DEC-107 (my decision) put the monthly budget behind a switch inside the view of one month. Withdrawn.
- Asked of the Product Team: a place without a month for every organization's monthly budget (proposal: tab "Budgets"); Spending changes only the current month.
- Data contract: no change; the two kinds of budget already are two records and two saves.
- Changed the same day, before it was built: no "Budgets" tab. The founder: "when we add the organization, maybe there we can already set the ... monthly budget". The monthly budget is set when adding an organization (optional) and seen and changed in its row on the API keys tab: one place, as in the model. Spending changes only the current month.
- For the contract and the design: adding with a budget is two saves, Key Vault first, then the budget; the budget is checked before the first. On a node that uses another node's vault the budget is its own and can be set there.
- Decided by the founder right after: "Okay, I think your idea is better" = the separate "Budgets" tab. The budget in the organization's row and in Add organization is withdrawn; the API keys tab stays as in 40f83cfa. The monthly budget is set in one place, the Budgets tab. Adding stays one save.

## SR-015 (2027-01-02): all pages reviewed against the contract (UI-F-007, f59d9818)

- Clicked by me with made-up data, English: monthly $100/$4, January $300/$3, monthly $120 while January keeps its own (message shown), January's own taken away, only January, monthly removed, refused amounts, February 1, December and January read-only; stopped conversation to this month's form, raise, back, Continue; the warning at 80 %; a node with another node's vault sets its own budget; both tabs at 390 px. Every figure is what the contract's rules give. Chinese pages and the page left open over a month's end: checked by the Product Team.
- One finding, UI-F-008: the link "Only this month" beside Save in Budgets reads like a way of saving and drops what was typed. To be removed.
- Contract: no field changed. Made clear: one read serves both tabs; a monthly save counts from the month in which the server receives it. REQ-110, AC-112, AC-113, DEC-112 added; DEC-107 withdrawn.

## SR-016 (2027-01-02): part A approved and designed (Task autobyteus-1097)

- Trigger: Task autobyteus-1097; the founder's approval of 2027-01-02, which took effect with the end of my review. UI-F-008 is done (84640455), checked by me in the code: the link is gone from Budgets.
- Requirements: `Approved`. Split into A (built now) and B (later Task). New for A: UC-025 to UC-033, REQ-111 to 114, AC-114 to 122, QR-101 to 103, rejected scenarios. DEC-111 decided, DEC-113 new. Nothing the founder saw changes.
- Contract: the conversion adds the new form and leaves the original as the backup. New record `vault.provider-organizations`; the usage column is added and filled, not renamed; only an organization with a key can be put in use. Reason: a failed change in place would have closed the whole vault.
- Design: `design-spec.md`, first version. `Large`, `High`, so it goes to architecture review.
- Left: the founder's last look at the pages, which the Product Team waits for before it integrates its design.

## SR-017 (2027-01-02): the Product Team's final specification linked (evidence only)

- Trigger: the Product Team's specification, word list and 60 pictures, f510d2c0. The pages are unchanged since 84640455.
- Checked against SR-016: rules, texts and pictures of part A agree with the requirements, the contract and the design. Two things it puts in part B, agreed: "Back to Workspace" returning to the conversation, and the small cleanups in Model Routing. Neither is in the approved scope of part A.
- Changed: `design-spec.md`, supplements; `solution-handoff.md`, link. No requirement, no design decision, no renewed approval.
- Left: as in SR-016.

## SR-018 (2027-01-02): architecture review round 1 (ARCH-REV-001, design only)

- Trigger: `design-review-report.md`, Fail, Design Impact, AR-001 to AR-004. Each checked in the code; all accepted.
- AR-001: the Gemini selection follows the chosen mode alone, so the key's owner refuses, with the label. The other reader of the selection keeps its code. Searched for other gates in front of the key's owner: none.
- AR-002: after a refused read the shared client answers with `selected()`.
- AR-003: predecessors file and its test over the registry.
- AR-004: when `keyChoices` goes, in the contract, section 7.
- Suggestions taken: the text for Use and Remove key without a key; `open()` with a `testTarget`; `--overwrite` in the rejected import scenario (wording, no change of behavior).
- Changed: `design-spec.md`, `data-contract.md`, one wording in `requirements-doc.md`, `docs/design-cases.md` Case 105. Approved behavior unchanged, no renewed approval. Still `Large`, `High`.
- Next: architecture review, round 2.

## SR-019 (2027-01-02): what "a record it can't read" means (IMP-F-001)

- Trigger: the implementation engineer's IMP-F-001 (IR-001, `implementation-handoff.md`, probe IMP-01). Checked in the code, accepted.
- AC-114 promised working other secrets for every unreadable record. `VaultEntries` closes the whole vault when a stored entry can't be decrypted, before any parser runs.
- Decision DEC-114: AC-114 is about a healthy vault. The protection for damaged storage stays as it is. Not taken: reading past the owner or resetting the health, which would weaken a security rule that predates this ticket, for a case without an everyday cause.
- Approval: by me, within the direction. No behavior of today changes, and the promise kept for the conversion is the one that matters to the owner: nothing is lost, the app opens. The founder is told.
- Changed: `requirements-doc.md` AC-114, DEC-114; `design-spec.md` shapes V9, V10, C5, C6, port, tests, walk; `data-contract.md` section 7; `investigation-notes.md` A-15. No new or changed production part. Still `Large`, `High`.
- Next: architecture review of this clarification, then implementation.

## SR-020 (2027-01-02): the page keeps its rows for adding (autobyteus-912)

- Trigger: the implementation engineer's question. The design's `VaultKeyList.vue` comes from before autobyteus-912 and would bring back "Add" that hides and a single new row that is lost on Remove. The founder on 2026-12-22: "I think the button should always be there".
- Checked: the four components compared line by line; only `VaultKeyList.vue` is concerned. I had missed it when I compared the design with the app (A-13).
- Changed: `design-spec.md`, Pages; `requirements-doc.md`, preserved behavior and AC-121. Rules K-8 and K-9 and the pictures VIS-004, 005 and 014 are read with this exception; the Product Team is asked to correct them.
- Approval: none needed, his earlier words apply. No change of structure, so no new architecture review.

## SR-021 (2027-01-02): the corrected page specification linked (evidence only)

- Trigger: the Product Team's eaa23a5e, which answers UI-F-009. Checked: `VaultKeyList.vue` against the app's file, the changed rules, pictures VIS-005 and 016. It agrees with SR-020, so the exception in AC-121 is gone.
- The Product Team compared every file of the design with `origin/personal` 6db0e7a26c and named three places where the design is older. They stay as the app has them.
- Changed: `design-spec.md`, supplements and Pages; `requirements-doc.md`, AC-121; `solution-handoff.md`, link. No new approval, no architecture review.
