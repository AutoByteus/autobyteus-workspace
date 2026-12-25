# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Audit (P-01–P-19) put to the founder; his direction "Reflect the real fact … each runtime has their own token money … design the data contract first" | N/A | N/A | Approved (Solution Designer within the direction, user informed); DEC-006 needs the founder | BEH-001–009, REQ-001–014, AC-001–013, DEC-001–008 | Requirements basis |
| SR-002 | Design (contract) | Data contract C-1–C-5 designed and validated (prototype W1–W5; Claude and Codex billing probes) | N/A | N/A | Contract Draft, shown to the founder; waits for DEC-006 | REQ-001–007, 010; QR-001 | REQ-010 reworded to the validated contract (activity overlap + daily facets, UTC days) |

| SR-003 | Design (contract) | Founder asked 2026-12-06 whether the contract was validated, consistent and clean; Solution Designer's own review | CR-1–CR-8 | Contract Draft (SR-002) | Contract Draft (SR-003), shown to the founder | REQ-001–005, DEC-006 | Rows become the only usage store with migration M-1; redundant and unsourced fields removed |
| SR-004 | Requirements | Founder 2026-12-14 (spend limits), 2026-12-17 (autobyteus-873), 2026-12-19 (autobyteus-880 F-004) | P-20 to P-26 | Draft | Ready for Approval | UC-001 to UC-018, REQ-015 to REQ-029, AC-014 to AC-027, DEC-009 to DEC-019 | Waits for the founder's approval with DEC-006 |
| SR-005 | Design (contract) | Founder 2026-12-21: contract, then the Product Team's UI design; base refreshed to 37759a4616 | autobyteus-779, 882 FU-004 | Ready for Approval | Approved for design and UI design; DEC-006 open | REQ-018 to 023, 030, 031; AC-028, 029; DEC-010, 018, 020 | Contract complete; Product design requested |
| SR-006 | Design (contract) | Product Designer 2026-12-21 and 22: billing word, languages, autobyteus-888 | - | SR-005 | Corrected; approval unchanged | REQ-003, 007, 018, 019, 024; AC-001, 004, 011 | UI design goes on |
| SR-007 | Design (contract) | Product Designer 2026-12-22: two gaps on the failed-turn card | - | SR-006 | Corrected; approval unchanged | REQ-023 to 025; AC-030, 031; C-9 to C-11 | UI design goes on |
| SR-008 | Requirements, contract | Founder 2026-12-22: cost per key must be visible | - | SR-007 | UC-019 added | REQ-032, AC-032, C-6, DEC-021 to 023 | Sent to the Product Team |
| SR-009 | Contract, one acceptance criterion | UI design revision 1 (product-ticket token-area-687), G-1 to G-8 | - | SR-008 | None | AC-028 (one wording) | C-5, C-6, C-10, C-11 |
| SR-010 | Requirements (two edge cases) | UI design revision 2 (e6b873a6), reviewed and passed 2026-12-22 | - | SR-009 | UI pass withdrawn 2026-12-23; revision 3 asked | AC-021, AC-033 | - |
| SR-011 | Contract | UI design revisions 3 to 5, reviewed 2026-12-23 | U-1, V-1 to V-4, W-1, X-1, X-2 | SR-010 | Corrected; approval unchanged | C-6, C-10 | Pass of revision 5 withdrawn with SR-012 |
| SR-012 | Requirements | Founder 2026-12-23: the UI is too complicated; a Spending tab | - | SR-011 | His decision; DEC-011 open | REQ-018, DEC-011, DEC-024 | UI design revision 6 |
| SR-013 | Requirements, contract | UI design revision 6 with grouping (6d043660), reviewed 2026-12-23 | Y-1, Y-2 | SR-012 | Corrected; DEC-006 and DEC-011 open | REQ-002, 017 to 019, 024, 032; UC-019; AC-016, 023, 032, 033; C-6, C-8 | Two points back to the designer |
| SR-014 | Requirements, contract | Founder 2026-12-23: no row for removed and other keys | - | SR-013 | His decision; DEC-006 and DEC-011 open | REQ-032, DEC-025, C-8 | Change asked of the designer |
| SR-015 | Requirements, contract | Founder 2026-12-23: a limit is a total, not monthly | - | SR-014 | His decision, DEC-011 closed; DEC-006 open | REQ-018, 020, 023, 032; AC-017, 019, 022, 032; C-7 to C-11 | Change asked of the designer |
| SR-016 | Requirements, contract | Founder 2026-12-23: a reset after paying in more | - | SR-015 | His decision; DEC-006 open | REQ-018, 020, 023, 032; AC-022, 032; DEC-026; C-3, C-7, C-8 | Change asked of the designer |
| SR-017 | Requirements, contract | Founder 2026-12-23: token figures first, limits in a second ticket | - | SR-016 | His decision; DEC-006 open | DEC-027; UC, REQ, AC and C-7 to C-12 listed in `spend-limits/README.md` | Smaller ticket; second ticket asked of the Project Task Manager |
| SR-018 | Contract, one acceptance criterion | Founder 2026-12-23: check what can be calculated, remove what is redundant | L-1 to L-5, C-1 to C-8 | SR-017 | Corrected; DEC-006 open | M-1, C-1, C-5; AC-003; DEC-029 | Points sent to the designer |
| SR-019 | Approval, contract, architecture design | Founder 2026-12-23: satisfied, go on | - | SR-018 | Approved; DEC-006 decided; design `Ready` | M-1, C-2, C-3a, C-3b, C-4, C-5, C-5a, C-6; REQ-010, 031; AC-009, 029 | `design-spec.md` |
| SR-020 | Contract, architecture design | Final UI package (`6d1adf32`), checked by the Solution Designer 2026-12-23 | - | SR-019 | Approval stands; design `Ready` | C-5a, C-5b, C-6; REQ-005; AC-005 | One agent query; Team and Org answers with members |
| SR-021 | Contract, architecture design | ARCH-REV-001, round 1, `Fail` (Design Impact) | AR-001 to AR-007, all accepted | SR-020 | Approval stands; design `Ready` for round 2 | C-3b, C-5, C-5a, C-5b, C-6, M-1; AC-009, AC-014 | See entry |
| SR-022 | Contract, architecture design | ARCH-REV-002, round 2, `Fail` (Design Impact) | AR-006, AR-008, AR-009, all accepted | SR-021 | Approval stands; design `Ready` for round 3 | C-5b, M-1 | See entry |
| SR-023 | Contract, architecture design, one acceptance criterion | API-REV-001, round 1, `Fail`; CRR-003 (Design Impact) | API-F-002, API-F-001 | SR-022 | Approval stands; design `Ready` for review | C-1, C-5, C-6, § 3, M-1; AC-002; DEC-030 | See entry |
| SR-024 | Requirements (acceptance and release) | Founder 2026-12-24, after DR-001 | - | SR-023 | Accepted; beta release asked for | AC-013, DEC-031 | Sent to the delivery engineer |

## Revision Entries

### SR-001 — Requirements from the audit and the founder's direction

- Trigger: Task autobyteus-687 and its dispatch comment; the audit report (`audit-report.md`); the founder's answer on 2026-12-01.
- Decisions made within the direction: DEC-001–DEC-005, DEC-007, DEC-008. Needs the founder: DEC-006 (new stored data).
- Approval: Solution Designer within the direction; the founder informed in the contract message.

### SR-002 — Data contract first

- Contract: `design-spec.md` § Data Contract (C-1 new table per run per runtime model; C-2 billing on daily facets; C-3 `billing` on observations; C-4 summary with `runtime_models[]` and true overall figures, cost/pricing top-level fields removed; C-5 Statistics).
- Validation: prototype test W1–W5 pass; Claude SDK `apiKeySource` and Codex `account/read` measured.
- Requirement change from validation: REQ-010 / AC-009 reworded (a per-run per-day store was rejected; Run details uses activity overlap with lifetime figures labelled; per-model period usage from facets; UTC days). Within the direction; reported to the founder.
- Next: the founder's answer on DEC-006, then the rest of the design.

### SR-003 — Contract self-review

- Trigger: the founder, 2026-12-06: "have you validated the data contract yourself? consistent and clean?"
- Findings CR-1–CR-8 (`data-contract.md` § Self-Review): usage stored twice (record and rows); two derivable token fields; an unread field; a row flag without a stored source; a count the rows could not compute; per-currency lists without a second currency; a run count too coarse for its text; a key the web would rebuild.
- Changes: rows are the only store of usage; M-1 copies existing totals into one before row per run and drops the record's usage columns; fields trimmed. Prototype revised and rerun (5/5 pass).
- Approval impact: DEC-006 now asks for M-1 (a change to stored token data, backup first).

### SR-004 - Spend limits, native refusals and failed turns, F-004

- Trigger: the three scope additions above.
- Changes: requirements restructured by use case (BEH-* and SCN-* replaced by UC-*; REQ-001 to 014 and AC-001 to 013 keep their IDs); REQ-015 to 029 and AC-014 to 027 added. DEC-009 to DEC-014 had been written into the Requirements table by mistake on 2026-12-14; they are in Decisions now.
- F-004 decisions: read again after a reconnect (DEC-016); the compaction note stays live only, with a label that stays true after a reload (DEC-017).
- Approval impact: the founder approves UC-007 to UC-018 and DEC-006 together. The data contract is extended after that.
- Addition, 2026-12-19 (PM, nonblocking): cleanup item R-5 from autobyteus-880 F-002 (dead display-entries function), under REQ-014. No behavior or approval impact.

### SR-005 - Complete contract on today's code

- Trigger: the founder, 2026-12-21, and his reminder to work on the latest code.
- Base: 4,001 commits since the first contract. The audit's problems all still exist. autobyteus-779 changed the premise "one key per provider": a limit now belongs to a labelled key, rows name the key, and one gate (`RunKeys`) covers every runtime.
- Validation: prototype 10 of 10; the real Claude Agent SDK stops after a refused call.
- The page stops adding up events (F-004 cause); CR-8's event key is withdrawn.
- Approval: his message orders the contract and the UI work; recorded as approval within the direction. It does not answer DEC-006.

### SR-006 - Corrections from the Product Designer's questions

- `api_key` became `per_token`; two languages, not three; limits only for keys of cloud model providers.
- autobyteus-888 (`ce4b368274`): only AutoByteus's own runtime and DeepSeek Harness spend on a vault key, so `paid_by` is dropped and the examples changed. Its Codex refusal change concerns reopening saved conversations; UC-015 and C-11 (own runtime) are not affected.
- autobyteus-498 (in delivery): accounts are not named in usage, by the founder's decision there (D-6, D-7).
- Base moved to c13b29eb61 on 2026-12-22 (founder's request): token usage, keys, relay and database schema unchanged since 4f85e08da4; 138 token tests pass. autobyteus-498 changed the failed-turn card, which reads reset dates live, so C-11 no longer stores one.

### SR-007 - Whose limit, whose date, which key

- A model's `blocked` becomes a list with a source per entry; both limits can block at once.
- A provider's refusal names the provider and key on the failed turn (`PROVIDER_LIMIT_REACHED`, or `limit_provider` without a labelled key).
- The run releases a key its provider refused for balance or quota (`run-keys.ts` releases only rejected keys today: 401 and refused-key texts, `refused-api-key.ts`).
- Readers of `blocked` to change: `model-router.ts`, `model-routing-sessions.ts`, `conversation-switch-options.ts`, `fallback-chooser.ts`, `usage-limit-detector.ts`, `launch-usability-check.ts`, `run-events-composition.ts`; web: `AvailableModelList.vue`, `AvailableAgentRuntimeRow.vue`, `modelRoutingPresentation.ts`, `availableAgentRuntimesPresentation.ts`, `peerModelSettings.ts`, `nodeRuntimeReading.ts`.

### SR-008 - Total spend and spend per key

- The founder restated the need: configure an amount per key, be stopped at it, and see what is spent. The first two were covered; a total across keys was not.
- Provider cost APIs: https://platform.claude.com/docs/en/manage-claude/usage-cost-api and https://developers.openai.com/api/reference/resources/organization/subresources/usage need an administrator key (read through search summaries, 2026-12-22).

### SR-009 - What the UI design needs from the contract

- Source: Product Team's design revision 1 (b5e956e3), its list G-1 to G-8, checked against the running reference on 2026-12-22.
- G-1, G-2: `limit` with its source on the switch notice and on routing's problem. G-3, G-4, G-5: one set of figures for period, day and row (C-6). G-6: `keyring`. G-7: server sum of an Org run. G-8: the "assumed" mark is dropped from AC-028.
- No stored field added: the daily rows already have tokens per part, cache state and costs per runtime, provider and model.
- Base moved to c0dde70420 (one documentation commit).

### SR-010 - UI design passed, two edge cases on the way back

- Design revision 2 (`design/token-area-687`, e6b873a6) passed the Solution Designer's review: limit cards follow Model Routing; no advice while a reset date is read.
- AC-033: today "Back to Workspace" after "Open Key Vault" opens no conversation (seen in the reference, which uses the app's code; not yet run in the app). It lies on the way to Continue, so it belongs to this ticket.
- AC-021: `noFallbackText` (`usage-limit-listener.ts`) says "usage limit" also for the owner's limit; and a notice after the card may take its buttons (`TurnFailureSegment.vue` offers Continue on the last message only).
- 2026-12-23: pass withdrawn after a second review, screen by screen, that the founder asked for: R-1 to R-7 and T-1 to T-7 sent to the Product Team (a double-click on Change limit removed the limit; the main button at the owner's limit was the one that fails; and others). Revision 3 follows.

### SR-011 - From the review of design revision 3

- Revision 3 (`aa007e36`) reviewed on every screen in English and Chinese, desktop and phone width, 2026-12-23. R-1 to R-7 and T-1 to T-7 are fixed.
- One finding goes back: U-1, the spend chart draws $0.00 on days whose spend was not recorded. Small points: V-1 to V-4.
- C-10: the owner's limit and spend are always answered live, asked for by the design's rule 29a. C-6: a day before `counts_from` has no spend figure. No stored field added.
- 2026-12-23, design revision 4 (`7b341c25`): U-1 and V-1 to V-4 are fixed. W-1 goes back: after "Open Key Vault", "Back to Workspace" still shows an empty page in the running design (AC-033), on the main way from a reached limit to Continue. C-6 now says that `total_usd` is the period's `billed_cost`, unrounded.
- 2026-12-23, design revision 5 (`1e4070d6`) passed the Solution Designer's review: W-1, X-1 and X-2 are fixed, checked in the running design in both languages. The founder's own look comes next; the technical design starts after his confirmation.

### SR-012 - A Spending tab

- The founder looked at design revision 5 on 2026-12-23 (the DeepSeek key page with its open limit form): "The UI is way too complicated". He asked for a separate tab that also shows how much was used, and chose the name "Spending".
- The pass of revision 5 is withdrawn. The review had checked whether each statement is right, not whether it is needed.
- REQ-018, DEC-024: spend and limits on the Spending tab; the API keys tab goes back to what it was. DEC-011: monthly only is proposed, his answer is open; the contract's `period` field stays until then.
- The designer gets the direction for this tab and is asked to simplify the other screens the same way.

### SR-013 - Less on the screens, same facts

- Design revision 6 with keys grouped by provider (`6d043660`) reviewed on 2026-12-23, simplicity first: walked and viewed in both languages, desktop and phone width. Two small points went back: Y-1 (nothing says that agents stop at the limit), Y-2 (a gap in Chinese numbers).
- The designer's five questions accepted: REQ-002 (calls in the opened row), REQ-017 and AC-016 ("Latest prompt" without an extra label), REQ-024 and AC-023 (no "not reported" line for API providers), REQ-019 (counting day only inside the shown period), contract C-6 and C-8.
- REQ-032, UC-019, AC-032, AC-033 follow the Spending tab. C-6 loses its list of keys and its second total; C-8 gets the month's answer. No stored field changed.
- 2026-12-23: Y-1 and Y-2 fixed (`fe49279a`), checked in the running design. Revision 6 passed the Solution Designer's review; the founder's own look is next, and the technical design starts after his confirmation.

### SR-014 - Only the keys he has

- The founder, looking at design revision 6: "Removed and other keys why do we show this? ... we basically just show what we have?" The row goes, and the tab's total is the sum of its keys.
- Token Statistics keeps counting all usage, so the two totals can differ. No stored field changed.
- Also his decision, same day: Spending is the last tab of the Key Vault (DEC-024).

### SR-015 - A limit is a total

- His example: $500 paid in, limit $490, agents stop at $490; a monthly limit would promise the same money again next month. This replaces the Solution Designer's proposal "monthly only".
- "Spent" on the Spending tab becomes the key's total since counting began, so that it can be compared with the limit. Periods stay in Token Statistics.
- `period`, the limit's `counts_from` and its reset date leave the contract. Provider limits keep their reset dates.

### SR-016 - A reset by hand

- $490 of $500 is spent; he pays in $600, resets, and sets $590. Saved with the new amount in one step.
- The reset stores the amount spent so far, not a day: the daily rows cannot be cut within a day. No usage record changes.
- The total over the keys leaves the Spending tab: keys may count from different days.
- 2026-12-23: the total limit (`22b9a4d8`) and the reset (`873a8e1b`) passed the Solution Designer's review in the running design. Two text points (Z-1, Z-2) go in with the founder's next feedback. He has confirmed the Spending tab before these two changes; the Token tab and Token Statistics are still to be seen by him.

### SR-017 - Two tickets

- This ticket: rows per runtime model with tokens, cost and the key that paid; prices; every call counted once; Token Statistics (it reads the stored totals that M-1 moves, so it cannot wait).
- Second ticket: limits, Spending tab, reset, stopping agents, provider refusals, failed turns reported as completed. Full documents as of SR-016 are kept in `spend-limits/`.
- 2026-12-23, the founder's own look at the Token tab: DEC-028 (words), in the design as `4b99a739`, reviewed. The design of this ticket alone is on `design/token-figures-687`; the second ticket's on `design/spend-limits`.

### SR-018 - What can be known about earlier usage

- All figures of the running design were recalculated: 10 runs, a Team, an Org, two periods, five groupings; no wrong sum.
- Old records keep the distinct runtime, provider and model of a run (`token-usage-run-record-state.ts`, `identitySummary`). With one value each, the row can name them. Before, every old run would have read "Not split by runtime and model".
- An old local run is known to have no bill; a cache rate over runtimes that partly did not report it is not known.
- 2026-12-23: all points built (`67d9322e`; token part alone `3cdb4167`) and passed; one word left ("Partly reported"). The founder's final look is next.
- Corrected the same day: the cache hit of an unsplit earlier-usage row is "Unknown", not "Partly reported"; old records cannot tell which runtimes left the cache out.

### SR-019 - Approval, and the technical design

- The founder, 2026-12-23: "if you think its consistant and the data model is clean now. im satisfied as well you can go on with your work. you have good recommendation". Recorded as yes to both questions asked: build it like the running design; the update may move the stored totals (DEC-006).
- M-1 changed while designing: older app-data migrations run after the SQL step and still use the old columns, so dropping them would break an update from an older version. The new step only adds rows; the old figures stay as the backup. Told to the founder.
- Contract additions found by tracing the code: run days (C-3a), the moment billing is recorded from (C-3b), `RUN_USAGE_CHANGED` (C-5a), an unreadable key name, one name per Claude model.
- Approval impact: none. Stored figures are treated more carefully than approved; the two new texts state facts.

### SR-020 - A member's figures include what it delegated

- Found while checking the final UI package against the design: the approved screens count a member's delegated runs (decided 2026-12-22), the design and today's member queries did not.
- One query answers for any agent; a Team or Org answers with its total and its members together. Three queries go.
- Run details also answers `countsFrom`, for the tooltip on days before the update.
- Approval impact: none; no screen and no stored record changes.

### SR-021 - After architecture review round 1

| Finding | Correction |
| --- | --- |
| AR-001 | The run of a calling agent comes from `ActiveCollaborationRootDirectory.rootOwning` (new, by `ownsAgentRun`), not from the Task tree. A member that left but still works is included, because its usage is in the total |
| AR-002 | The answer lists every own agent, former ones included, and the total is over exactly these; the page shows the members of its view. Org: current and former units (`allUnitRunsOf`). Team: records by root Team, as today. `members[]` is now `agents[]` |
| AR-003 | A Team is listed whole when any member had usage in the period; applied by the run list's provider. Delegated runs keep their own rows |
| AR-004 | The three fields are removed from C-5, its example and the types to port |
| AR-005 | The app-data migration sets the date to `coverage_start` where it is empty and earlier usage exists; shapes 12 and 13 |
| AR-006 | DS-005 asks `isRelayed()` |
| AR-007 | Both module docs are in the change list |
| Suggestion on key names | Taken: with a vault that cannot be reached and no key held, every model call could wait for its timeout. Names come from the list held |
| Suggestion on the cache-write text in Token Statistics | Not taken: the approved screens do not have it |

- Approval impact: none. No screen, no stored record and no approved rule changes.

### SR-022 - After architecture review round 2

| Finding | Correction |
| --- | --- |
| AR-008 | One rule for a Team and for each unit of an Org: the agents of its file, former ones included, together with those whose records name it as root Team. Listed when the agent, or anything it delegated, used tokens |
| AR-006 | The first step of DS-005 needs a relayed node and a relayed route |
| AR-009 | Only the first attempt since the start is waited for, successful or not |
| Suggestion: `AgentOrgRunManager.unitRunsOf` | Taken: it already gives current and former units. The planned `allUnitRunsOf` is gone |
| Suggestion: host without a coverage record | Taken: the update touches nothing there; shape 14 |

- Checked for AR-008: what `agentsOf` keeps in memory is dropped when members change (`runPartsChanged`), so a new member is not missed.
- Approval impact: none.

### SR-023 - After API/E2E round 1

- **My error:** C-5 counted only the tokens of rows in which nothing has a price. REQ-003 asks for all tokens without a price. As soon as a model gets its price between two calls, its row has both, and the count fell to 0 in the run, its Team and Token Statistics. I had checked the rule on rows of one kind only.

| Question of CRR-003 | Decision |
| --- | --- |
| 1. Meaning | All tokens without a price, wherever they are; on each row and each sum |
| 2. Source for a run | Its own column in C-1, written per call by the fold. Daily rows need none |
| 3. A call priced in part | Only the tokens of the parts without a price |
| 4. Earlier usage priced in part | Not known, and so is every sum with it: "part has no price" without a number (DEC-030) |
| API-F-001 | One change with it: the count or the remark stands under every amount |

- Not chosen: counting from the daily rows (they do not name the run); one row per price status (one model would then have two rows on the screen); showing the known part of an unknown sum (a number that is too small).
- Size and risk: unchanged, `Large` and `High`.
- Approval impact: none. REQ-003 and the approved screens already say this; no text and no picture changes.

### SR-024 - The founder accepts and asks for a beta release

- His words, 2026-12-24: "Can you write into the requirement and then notify the delivery, ask the delivery engine to do a beta release?"
- AC-013 is closed by it: he was told that he could look first or accept the Solution Designer's check. He did not say that he looked himself.
- Behavior, contract, design and code: unchanged. No review or test is needed because of this entry.
