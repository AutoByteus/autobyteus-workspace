# Code Review Report: token-area-per-provider (autobyteus-687)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `requirements-doc.md` (AC-002, DEC-030); data contract `data-contract.md`; both SR-023
- Investigation Notes / Solution Revision Record: `investigation-notes.md` (not read in full), `solution-revision-record.md` (SR-018 to SR-023)
- Design Spec: `design-spec.md` (SR-023)
- Supplemental Task Artifacts: UI design, `/Users/normy/autobyteus_org/autobyteus-web-design`, commit `6d1adf32`, `tickets/done/token-area-687/ui-ux-spec.md` and `ui-copy.md`
- Design Review Report: `design-review-report.md`; relevant revision ARCH-REV-004 (pass)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md`; IR-003
- Code Review Revision Record: `code-review-revision-record.md`; current ID `CRR-004`
- Current Review Round: 4; Review Scope: `Full Re-Audit`; Prior Review Round Reviewed: 3 (CRR-003, failure origin)
- Review Scope Evidence: the change adds a stored column and changes the shared usage types, so every structural check and the scorecard were done again. For code that did not change since CRR-001 and CRR-002, their evidence was used
- Trigger: IR-003, the correction of API-F-001 and API-F-002
- Latest Authoritative Round: 4
- API/E2E documents read: `api-e2e-execution-coverage-report.md`, API-REV-001. Delivery and failure-origin fields: `N/A`

## Routing Classification Review

- Task size `Large`, architectural risk `High`; route `Implementation Review`; independent source review required: `Yes`
- Classification correction required: none

## Review Scope

- This round: `git diff a612321ead..200e79806a`, read line by line; HEAD `b650b3c885` adds documents only
- Whole change: `git diff 13324d3376 HEAD`: gates, file sizes, test plan and target merge done again
- Areas: fold, record, transaction and repositories; both migration steps; figures, summaries, statistics, GraphQL; billing of every runtime and key names; usage notice; price lists; contracts; web stores, scope, Token tab, Token Statistics, texts in both languages, docs, tests by plan and placement
- Excluded: `spend-limits/` (autobyteus-937); generated files; pictures of the UI design (texts and rules compared, no pixels)
- Today's target `090d049444` (autobyteus-834 and the version bump to 1.5.21-beta.4) is not merged. `git merge-tree`: one conflict, in `docs/design-cases.md`. Both sides also changed `active-collaboration-root-directory.ts` (different parts), `generated/graphql.ts` and `GLOSSARY.md`. The target changed `pnpm-lock.yaml`, `vitest.config.ts` and adds a test setup file, so the merge needs its rerun plan

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design spec's use cases verified against the code: yes; design review ARCH-REV-004 confirmed
- Behavior-basis status: `Confirmed`. Newly discovered behavior: none. Remaining ambiguity: none

| UC ID | Status | Implementation Path And Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `token-usage-run-fold` → `token-usage-run-repository` (record, row, day and daily facet in one `$transaction`) → `usage-figures` → mapper → `RunUsageFigures`. Count: price step per call → `unpricedTokensOf` → added to the row's `unpriced_tokens` → sum → amber line, or "part has no price" | - |
| UC-002 | Confirmed | `AgentTokenUsageSummaryService` and `DelegatedRunAgentsReader` (own agents by file and by record; total over exactly those); composition passes the real `unitRunsOf`; the count of a Team is the sum of its rows' counts, empty when one is; `RunUsageFeed` → `RunStatusService` → `useTokenUsageWorkspaceScope` | - |
| UC-003 | Confirmed | `usage-billing-resolver`, `claudeBillingOf`, `codex-thread-billing`, `heldKeyIdOf`, `token-usage-display-names` | - |
| UC-004 | Confirmed | `price-only-models`, `llm-model-pricing`. Claude and Grok prices compared by me with the official pages today: equal | - |
| UC-005 | Confirmed | `statistics-provider`, analytics provider, Settings pages match C-6. A daily row gets its count in its codec, from its own price state, so a period counts what its days count. Sort: click on Est. cost → `toggleSort` → `compareRows` → `compareMoney` → rows in the order of the amounts shown | - |
| UC-006 | Confirmed | Partial-stream path, page sums, `mixed`, second summary schema and dropped queries are gone; no reader left | - |
| UC-007 | Confirmed | `keep()` takes only a higher `revision` | - |
| UC-008 | Confirmed | `RunStatusFeed` gives one usage notice per held run after a reconnect; `viewReplaced` after a snapshot | - |
| UC-009 | Confirmed | Latest prompt stays the agent's own, also with delegated runs; marks unchanged | - |

## Supported Product Scenario And Reachability Gate

| Scenario ID | IDs | Kind | Actor | Goal | Entry | Shape | Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-005 | User | A person looking back at past work | "Which run was it?": find the expensive run | Settings → Token Statistics → Run details → click Est. cost | Normal | `toggleSort` → `compareRows` → `sortedRows` | Runs in the order of the amounts shown | UI spec UXJ-4 and E-8 ("each can be sorted"); requirements DEC-003 | Supported Normal Scenario | Use |
| S-2 | UC-003 | User | A person who stops a run while Claude works | The run ends | Stop a run | Normal | `terminate` → `cleanupSessionResources` | No wrong billing is stored | Code | Supported Normal Scenario | Investigate |
| S-3 | UC-001, 002, 005 | User | Somebody who goes on in a conversation after an update | See what the conversation cost, and for how much of it no price is known | Token tab, Team table, Token Statistics | Normal | As UC-001 above | The count has exactly the tokens without a price | AC-002; reproduced by API/E2E in the packaged app | Supported Normal Scenario | Use |
| S-4 | UC-001, old data | User | The same, with usage from before the update that had a price only in part | As S-3 | Same | Normal | M-1 → row with an empty count → stays empty after new calls | "part has no price", no number | DEC-030 | Supported Normal Scenario | Use |
| C-1 | Engineering contract | Contract | - | Tests changed are in the plan's groups | TESTING.md, "Using the test catalog" | Normal | - | Plan names every group touched | TESTING.md | Supported | Use |

### Candidate Finding And Mechanism Gate

CAND-1 to CAND-6 are from round 1, CAND-7 to CAND-10 from this round.

| Candidate | Observation | Scenario | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-1 | Sort by Est. cost reads only the billed amount | S-1 | Anyone on Claude Max or ChatGPT, and everyone for runs from before the update (all are "Billing unknown"). No coincidence | All such rows get −1 and fall back to the row ID; the order ignores the amounts and does not change with the direction | Probe in round 1 | Promote | This ticket (the change caused it) | CR-687-001, resolved in `5932b76a2f` |
| CAND-2 | Two catalog groups with changed tests are not in the plan | C-1 | Structure, none needed | A later reader of the plan does not run them | `test-catalog:files` | Promote | This ticket | CR-687-002, resolved in the handoff |
| CAND-3 | `ClaudeCallUsageTracker` reads the billing after awaiting the context read, when `openProcess` can be `null` | S-2 | - | Not reached: on terminate the listeners go in the same step as the process, so no event is delivered; a process exit is told only after the pending frame is done (`runPump`) | `claude-session-cleanup.ts`, `claude-session-process.ts` | Reject | - | Not reachable |
| CAND-4 | `groupFigures` takes the cache state of the first row when no row has a rate | UC-005 | - | "—" or "Not reported" for a group of both; both are true of a part | `usageFormatting.ts` | Reject | - | No rule broken |
| CAND-5 | The page adds up rows in `groupFigures` | UC-005 | - | One answer only; reads nothing else | `data-contract.md` C-6 allows it | Reject | - | Approved |
| CAND-6 | `storedUnitRunsOf` has a silent empty default | UC-002 | - | The composition passes the real one | `collaboration-composition.ts` | Reject | - | No wrong behavior in production |
| CAND-7 | "Never below 0" is applied per call for a run and to the sum for a daily row; the two could differ | S-3 | - | Only for a call whose runtime does not say how it counts input | Every runtime and provider normalizer in the repository says it (`input_token_semantic`) | Reject | - | Not reachable |
| CAND-8 | A missing part with an unknown name counts as 0 | S-3 | - | The names come from one place, `token-cost-calculator`, and all are in the list or in the contract as "adds nothing". The one other name (`claude_sdk_selected_configured_price`) comes only with `price_missing`, which counts all | `token-cost-calculator.ts`, `claude-sdk-model-usage-reconciler.ts` | Reject | - | Not reachable |
| CAND-9 | The page reads a field that a query forgot as "not known" | S-3 | - | It happened once in this round and was found; both row lists are now compared by a test | `operationDocuments.spec.ts` | Reject | - | Handled |
| CAND-10 | Other folders of the picked groups could hide red tests, as the Org migration tests were | C-1 | - | I listed the picked tests that touch usage and had no recorded run, or none since IR-001, and ran them: 55 passed | See Checks I Ran | Reject | - | None is red |

## Differences From The Design

I checked the eleven rows of the handoff's list. The judgment holds: none changes approved behavior. A missing `apiKeySource` gives "Billing unknown", which is what REQ-007 asks when the runtime does not tell. The additional prices follow REQ-008.

IR-003 adds no difference: SR-023's list for the server, the page and the tests is done as written, and both suggestions of the architecture review too. The sort by cost follows the UI reference's text (E-8), not its code (CRR-001).

## Structural / Design Checks

All rows were checked for this round's change. What CRR-001 and CRR-002 say of unchanged code still holds.

| Check | Cat. | Result | Evidence | Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Count: `price_missing` counts all, `estimated` and `local` nothing, a partly priced call only its missing parts; thinking is not counted twice; empty plus anything stays empty. Every amount on the page has the count, the remark, or (run card with several rows) the row below it. Sort, `compareMoney`: first kind that differs decides, in the shown order; missing is −1, so below $0; nothing is added up. Direction and tie by row ID as before; other columns unchanged. Other paths carried from CRR-001 | - |
| Behavior-defining supplements | 1 | Pass | A-5 and A-6a hold together now: also a single row keeps the remark, under the amount above it. E-8 and UXJ-4 hold. Texts of `ui-copy.md` compared in both languages: equal | - |
| Data contract | 2 | Pass | Requirement against contract: REQ-003 and AC-002 ask for all tokens without a price, and § 3 now defines exactly those. Contract against code: C-1 to C-6 in codecs, DTO, GraphQL, mapper. The column repeats nothing: a merged row cannot give the count | - |
| Persisted-data transition | 2 | Pass | `Migration Required`: additive SQL, then a sealed app-data step that copies and compares figures; no dual read. The count of earlier usage is written in the statement that makes the row. The SQL step was changed in place; it is on this branch only, no release has it | - |
| Reusable owned structures | 2 | Pass | One DTO for every stream; one mapper; one figures type | - |
| Shared-structure tightness | 2 | Pass | Second summary schema gone | - |
| Spine preserved | 3 | Pass | DS-001 to DS-005 run through the designed owners | - |
| Off-spine concerns | 3 | Pass | Names and billing serve their owners | - |
| Task design health | 4 | Pass | Handoff's assessment matches the code | - |
| Ownership boundaries | 4 | Pass | One key function, one fold, one figures builder | - |
| Capability reuse | 4 | Pass | `AgentRunActivity`, `RunStatusService` reused | - |
| Coordination ownership | 4 | Pass | - | - |
| No duplication | 4 | Pass — deviation recorded, reason holds | `groupFigures` adds up rows (`data-contract.md` C-6); its copy of the rule for the count is gone, `unpricedTokensOf` is the only one. M-1 has its own frozen form, as a sealed migration must. Order of the kinds: `moneyFigures` and `compareMoney` read one list | - |
| Empty indirection | 4 | Pass | None added | - |
| Authoritative Boundary Rule | 4 | Pass | Tables are read only through `TokenUsageRunStore` and the analytics repository | - |
| Dependency graph | 5 | Pass | `check:module-cycles --ticket`, run by me at `bb57201be5`: 0 new pairs, 3 old pairs gone, exit 0; again at `b650b3c885`: 0 new pairs, the same 8 notes. `unpriced-tokens.ts` is imported by the fold and by the codec of a daily row; both folder directions existed. The 8 review notes are edges inside existing groups; the handoff accepts them with reasons, and none is a forbidden edge of the design | - |
| Visible dependencies | 5 | Pass | Resolver, feed and readers get theirs by constructor | - |
| Interface clarity | 6 | Pass | `unpricedTokensOf(pricing, tokens)` is pure and says when it gives null. One agent, one Team, one Org query, each with its own ID | - |
| Separation, file responsibility | 7 | Pass | - | - |
| File placement | 7 | Pass | - | - |
| Layout | 7 | Pass | - | - |
| Naming | 8 | Pass | Glossary: runtime model, billing, earlier usage | - |
| Patch-on-patch | 9 | Pass | - | - |
| Test scenarios | 11 | Pass | The count goes through the real price step, fold and daily codec: each missing part alone, two together, a price that comes between two calls, a Team, a period against its days, an unknown count. The page is tested with a number, with none and with 0 in the run card, Run details, a group and a row; the Team table with all three among its members. Four sort cases through the column's button, in both directions: each kind alone, and a mix with $0 and no money | - |
| Fixtures | 11 | Pass | `test-support/usageFigures.ts`, server helpers | - |
| No stale tests | 11 | Pass | The e2e test that expected the wrong 0 expects 240 now, which its own daily buckets already said. Removed specs cover removed behavior; the statistics cases are in the GraphQL e2e | - |
| Plan: tests outside the groups | 11 | Pass | Checked by me with `test-catalog:files`: all 99 changed test files are in the plan's groups | - |
| Plan: folder and name of new tests | 11 | Pass | Each added test is in its feature's folder; new here: `unit/token-usage/projections/unpriced-tokens` | - |
| Catalog | 11 | Pass | `check:test-catalog`: 3,729 files, 65 groups, OK | - |
| API/E2E readiness | 11 | Pass | - | - |

## Checks I Ran

At `b650b3c885`, made-up data, `env -i` with its own home and temporary folder:

- Ten test files of the plan's groups that touch usage or its migrations and had no recorded run in this ticket, or none since IR-001: 55 tests passed. They are the four `*.integration.test.ts` files inside `tests/app-data-migrations` (the unit script leaves them out by name), `integration/agent-team-execution` (two), `application-run-single-stop`, `memory-layout-and-projection`, `integration/app-data-migrations` and `custom-provider-readable-id-startup-migration.e2e`
- Secret gate: 76 commits, pass. `check:contract-dist`, `check:test-catalog`, `check:module-cycles --ticket`: pass

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines (146 files, checked again). IR-003 changes none by more than 220 lines.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `delegation-index.ts` | 492 | 492 | Pass | No | Pass | Pass | - | - |
| `claude-session.ts` | 499 | 483 | Pass | No | Pass | Pass | - | - |
| `token-usage-stats.ts` (GraphQL) | 295 | 108 | Pass | +61/−281 | Pass | Pass | - | - |
| `tokenUsageMeterStore.ts` | 460 | 127 | Pass | +108/−466 | Pass | Pass | - | - |
| `TokenUsageMeterPanel.vue` | 457 | 118 | Pass | +47/−405 | Pass | Pass | - | - |
| `TeamTokenUsageSummary.vue` | 324 | 69 | Pass | +60/−348 | Pass | Pass | - | - |
| `useTokenUsageWorkspaceScope.ts` | 202 | 81 | Pass | +62/−185 | Pass | Pass | - | - |
| `tokenUsageRunStatistics.ts` | 203 | 53 | Pass | +30/−198 | Pass | Pass | - | - |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanisms | Pass | Frozen codecs are inside the migration only |
| No old behavior kept | Pass | Unread old columns are approved (FU-004) |
| Dead code removed in touched files | Pass | Both forms of the old count rule are gone. Removed queries, keys and components have no reader left |

Dead or obsolete items: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change: `token_usage.md`, `token_meter.md`, `agent_execution_architecture.md`, `GLOSSARY.md`, `docs/design-cases.md`. They match the code. IR-003 updates `token_usage.md` and `token_meter.md`

## Additional Material Premise Validation

Upstream premises: "a daily row holds only calls that lack the same prices" confirmed in `token-usage-analytics-contribution.ts` (`costSignature` is a part of its identity). New or reclassified: None.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - (CR-687-001, API-F-001 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | - (API-F-002 resolved) |
| 3 | Data-Flow Spine | 10 | - |
| 4 | Ownership And Boundaries | 10 | - |
| 5 | Dependency Graph | 10 | - |
| 6 | API / Interface Clarity | 10 | - |
| 7 | Separation And Placement | 10 | - |
| 8 | Naming And Readability | 10 | - |
| 9 | No Compatibility / Legacy | 10 | - |
| 10 | Cleanup | 10 | - |
| 11 | Tests And API/E2E Readiness | 10 | - (CR-687-002 resolved) |

Overall: 10. Pass bar (9.2 in every category): met. All categories scored again. A 10 means no open finding, not that everything was run: see Residual Risks.

## Findings

None open. API-F-001, API-F-002 (both `High`), CR-687-001 (`High`) and CR-687-002 (`Low`) are resolved; their evidence is in `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Pass`

## Recommended Recipient

- `/api_e2e_engineer`; then an informational note to `/implementation_engineer`

## Residual Risks

- The run card in the Token tab with a count or the remark was seen in component tests only, not in a running app. API-20 covers it
- Databases made by earlier builds of this branch lack the new column and must be made again
- Today's target is not merged; see Review Scope
- Live suites with paid models were changed and not run, by the founder's limit. The handoff lists them
- OpenAI and Gemini prices were not compared again by me; the engineer read their pages today
- Test results other than the ones named here are the engineer's. The one red web test, `server-setting-descriptions-catalog`, is on the base too (FU-912-01)
- AC-013 is the founder's own check in the desktop app

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: 10; no category below 10; no `Low` finding passed with
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: reviewed code `200e79806a`, base `13324d3376`
