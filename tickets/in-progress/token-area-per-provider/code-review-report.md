# Code Review Report: token-area-per-provider (autobyteus-687)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `requirements-doc.md`; data contract `data-contract.md`
- Investigation Notes / Solution Revision Record: `investigation-notes.md` (not read in full), `solution-revision-record.md` (SR-018 to SR-022)
- Design Spec: `design-spec.md` (SR-022)
- Supplemental Task Artifacts: UI design, `/Users/normy/autobyteus_org/autobyteus-web-design`, commit `6d1adf32`, `tickets/done/token-area-687/ui-ux-spec.md` and `ui-copy.md`
- Relevant Solution Revision IDs: SR-022
- Design Review Report: `design-review-report.md`; relevant revision ARCH-REV-003 (pass)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md`; IR-001
- Code Review Revision Record: `code-review-revision-record.md`; current ID `CRR-001`
- Current Review Round: 1; Review Scope: `Full Review`; Prior Review Round Reviewed: none
- Trigger: IR-001 ready for source review
- Latest Authoritative Round: 1
- API/E2E, delivery and failure-origin fields: `N/A`

## Routing Classification Review

- Task size `Large`, architectural risk `High`; route `Implementation Review`; independent source review required: `Yes`
- Classification correction required: none

## Review Scope

- Reviewed: `git diff 13324d3376 HEAD`, code at `0cff88fece` (HEAD `bb57201be5` adds documents only)
- Areas: fold, record, transaction and repositories; both migration steps; figures, summaries, statistics, GraphQL; billing of every runtime and key names; usage notice; price lists; contracts; web stores, scope, Token tab, Token Statistics, texts in both languages, docs, tests by plan and placement
- Excluded: `spend-limits/` (autobyteus-937); generated files; pictures of the UI design (texts and rules compared, no pixels)
- Today's target `cb88731622` is one documents commit ahead; `git merge-tree` shows no conflict

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design spec's use cases verified against the code: yes; design review ARCH-REV-003 confirmed
- Behavior-basis status: `Confirmed`. Newly discovered behavior: none. Remaining ambiguity: none

| UC ID | Status | Implementation Path And Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `token-usage-run-fold` → `token-usage-run-repository` (record, row, day and daily facet in one `$transaction`) → `usage-figures` → mapper → `RunUsageFigures` | - |
| UC-002 | Confirmed | `AgentTokenUsageSummaryService` and `DelegatedRunAgentsReader` (own agents by file and by record; total over exactly those); composition passes the real `unitRunsOf`; `RunUsageFeed` → `RunStatusService` → `useTokenUsageWorkspaceScope` | - |
| UC-003 | Confirmed | `usage-billing-resolver`, `claudeBillingOf`, `codex-thread-billing`, `heldKeyIdOf`, `token-usage-display-names` | - |
| UC-004 | Confirmed | `price-only-models`, `llm-model-pricing`. Claude and Grok prices compared by me with the official pages today: equal | - |
| UC-005 | Confirmed, with a defect | `statistics-provider`, analytics provider, Settings pages match C-6 | Sort by Est. cost: CR-687-001 |
| UC-006 | Confirmed | Partial-stream path, page sums, `mixed`, second summary schema and dropped queries are gone; no reader left | - |
| UC-007 | Confirmed | `keep()` takes only a higher `revision` | - |
| UC-008 | Confirmed | `RunStatusFeed` gives one usage notice per held run after a reconnect; `viewReplaced` after a snapshot | - |
| UC-009 | Confirmed | Latest prompt stays the agent's own, also with delegated runs; marks unchanged | - |

## Supported Product Scenario And Reachability Gate

| Scenario ID | IDs | Kind | Actor | Goal | Entry | Shape | Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-005 | User | A person looking back at past work | "Which run was it?": find the expensive run | Settings → Token Statistics → Run details → click Est. cost | Normal | `toggleSort` → `valueForSort` → `sortedRows` | Runs in the order of the amounts shown | UI spec UXJ-4 and E-8 ("each can be sorted"); requirements DEC-003 | Supported Normal Scenario | Use |
| S-2 | UC-003 | User | A person who stops a run while Claude works | The run ends | Stop a run | Normal | `terminate` → `cleanupSessionResources` | No wrong billing is stored | Code | Supported Normal Scenario | Investigate |
| C-1 | Engineering contract | Contract | - | Tests changed are in the plan's groups | TESTING.md, "Using the test catalog" | Normal | - | Plan names every group touched | TESTING.md | Supported | Use |

### Candidate Finding And Mechanism Gate

| Candidate | Observation | Scenario | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-1 | Sort by Est. cost reads only the billed amount | S-1 | Anyone on Claude Max or ChatGPT, and everyone for runs from before the update (all are "Billing unknown"). No coincidence | All such rows get −1 and fall back to the row ID; the order ignores the amounts and does not change with the direction | Probe, see CR-687-001 | Promote | This ticket (the change caused it) | Order by each kind in turn |
| CAND-2 | Two catalog groups with changed tests are not in the plan | C-1 | Structure, none needed | A later reader of the plan does not run them | `test-catalog:files` | Promote | This ticket | Complete the plan |
| CAND-3 | `ClaudeCallUsageTracker` reads the billing after awaiting the context read, when `openProcess` can be `null` | S-2 | - | Not reached: on terminate the listeners go in the same step as the process, so no event is delivered; a process exit is told only after the pending frame is done (`runPump`) | `claude-session-cleanup.ts`, `claude-session-process.ts` | Reject | - | Not reachable |
| CAND-4 | `groupFigures` takes the cache state of the first row when no row has a rate | UC-005 | - | "—" or "Not reported" for a group of both; both are true of a part | `usageFormatting.ts` | Reject | - | No rule broken |
| CAND-5 | The page adds up rows in `groupFigures` | UC-005 | - | One answer only; reads nothing else | `data-contract.md` C-6 allows it | Reject | - | Approved |
| CAND-6 | `storedUnitRunsOf` has a silent empty default | UC-002 | - | The composition passes the real one | `collaboration-composition.ts` | Reject | - | No wrong behavior in production |

## Differences From The Design

I checked the eleven rows of the handoff's list. The judgment holds: none changes approved behavior. A missing `apiKeySource` gives "Billing unknown", which is what REQ-007 asks when the runtime does not tell. The additional prices follow REQ-008.

One thing is not on that list and does change behavior: the sort of CR-687-001. The UI reference has the same line, but its text says that the column can be sorted.

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-687-001; all other paths traced without a defect | Fix |
| Behavior-defining supplements | 1 | Fail | Same finding (E-8). Texts of `ui-copy.md` compared in both languages: equal | Fix |
| Data contract | 2 | Pass | C-1 to C-6 against codecs, DTO, GraphQL, mapper | - |
| Persisted-data transition | 2 | Pass | `Migration Required`: additive SQL, then a sealed app-data step that copies and compares figures; no dual read | - |
| Reusable owned structures | 2 | Pass | One DTO for every stream; one mapper; one figures type | - |
| Shared-structure tightness | 2 | Pass | Second summary schema gone | - |
| Spine preserved | 3 | Pass | DS-001 to DS-005 run through the designed owners | - |
| Off-spine concerns | 3 | Pass | Names and billing serve their owners | - |
| Task design health | 4 | Pass | Handoff's assessment matches the code | - |
| Ownership boundaries | 4 | Pass | One key function, one fold, one figures builder | - |
| Capability reuse | 4 | Pass | `AgentRunActivity`, `RunStatusService` reused | - |
| Coordination ownership | 4 | Pass | - | - |
| No duplication | 4 | Pass — deviation recorded, reason holds | `groupFigures`, `data-contract.md` C-6 | - |
| Empty indirection | 4 | Pass | None added | - |
| Authoritative Boundary Rule | 4 | Pass | Tables are read only through `TokenUsageRunStore` and the analytics repository | - |
| Dependency graph | 5 | Pass | `check:module-cycles --ticket`, run by me at `bb57201be5`: 0 new pairs, 3 old pairs gone, exit 0. The 8 review notes are edges inside existing groups; the handoff accepts them with reasons, and none is a forbidden edge of the design | - |
| Visible dependencies | 5 | Pass | Resolver, feed and readers get theirs by constructor | - |
| Interface clarity | 6 | Pass | One agent, one Team, one Org query, each with its own ID | - |
| Separation, file responsibility | 7 | Pass | - | - |
| File placement | 7 | Pass | - | - |
| Layout | 7 | Pass | - | - |
| Naming | 8 | Pass | Glossary: runtime model, billing, earlier usage | - |
| Patch-on-patch | 9 | Pass | - | - |
| Test scenarios | 11 | Pass | The sort test has only one run with a non-billed amount; its case belongs to CR-687-001 | With the fix |
| Fixtures | 11 | Pass | `test-support/usageFigures.ts`, server helpers | - |
| No stale tests | 11 | Pass | Removed specs cover removed behavior; the statistics cases are in the GraphQL e2e | - |
| Plan: tests outside the groups | 11 | Fail | CR-687-002 | Fix |
| Plan: folder and name of new tests | 11 | Pass | 20 added tests and helpers; each in its feature's folder | - |
| Catalog | 11 | Pass | `check:test-catalog`: 3,727 files, 65 groups, OK | - |
| API/E2E readiness | 11 | Pass | After the fix | - |

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines.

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
| Dead code removed in touched files | Pass | Removed queries, keys and components have no reader left |

Dead or obsolete items: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change: `token_usage.md`, `token_meter.md`, `agent_execution_architecture.md`, `GLOSSARY.md`, `docs/design-cases.md`. They match the code

## Additional Material Premise Validation

Upstream premises: unchanged. New or reclassified: None.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-687-001 |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine | 10 | - |
| 4 | Ownership And Boundaries | 10 | - |
| 5 | Dependency Graph | 10 | - |
| 6 | API / Interface Clarity | 10 | - |
| 7 | Separation And Placement | 10 | - |
| 8 | Naming And Readability | 10 | - |
| 9 | No Compatibility / Legacy | 10 | - |
| 10 | Cleanup | 10 | - |
| 11 | Tests And API/E2E Readiness | 9.5 | CR-687-002 |

Overall: 9.7. Pass bar (9.2 in every category): not met in category 1.

## Findings

### CR-687-001: Run details does not sort by the costs it shows

- Severity `High`, category 1. Protects UC-005, UI spec E-8 and UXJ-4. Candidate CAND-1. `Local Fix`, implementation
- Problem: `autobyteus-web/components/settings/token-usage/TokenUsageTaskStatisticsTable.vue:216` sorts by `row.figures.billedCost ?? -1`. A run whose money is "Subscription" or "Billing unknown" always counts as −1. For a person on Claude Max or ChatGPT no run is sorted. Right after the update this holds for everybody's past runs, because all their usage is "Billing unknown". Before the change, the sort used the whole estimated cost, so this worked
- Evidence: a temporary spec with three runs (removed again) of $5, $90 and $0.50, once as subscription and once as billing unknown. Descending and ascending both give $5, $90, $0.50
- Action: compare the amounts kind by kind, in the order in which they are shown: billed, then subscription, then unknown, each only with its own kind and a missing one lowest. That keeps the reference's order for billed runs and adds up nothing. Add a case to `TokenUsageTaskStatisticsTable.spec.ts` for runs with only a subscription and only unknown billing, in both directions

### CR-687-002: Two groups are missing in the Test Impact Plan

- Severity `Low`, category 11. Protects TESTING.md, "Using the test catalog". Candidate CAND-2. `Local Fix`, implementation
- Problem: the change edits tests of two groups that the plan does not pick:
  - `server-lifecycle`: `prisma-import-lifecycle`, `app-data-capability-readiness` and `token-usage-current-schema-readiness`. `tests/unit/config` is also in no recorded run
  - `compaction`: two live suites, `autobyteus-compaction-cache-reuse-live` and `autobyteus-compaction-token-reading-live`
- Evidence: `pnpm test-catalog:files` per group against the changed files. I ran the three `server-lifecycle` files: 19 passed
- Action: add both groups to the plan with their decision; say that the two live suites were changed and not run

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Local Fix`, implementation-owned

## Recommended Recipient

- `/implementation_engineer`. The fix returns for source review, then API/E2E

## Residual Risks

- Live suites with paid models were not run, by the founder's limit
- OpenAI and Gemini prices were not compared again by me; the engineer read their pages today
- Test results other than the ones named here are the engineer's

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: 9.7; category 1: 7 (CR-687-001); category 11: 9.5 (CR-687-002)
- Failure Origin: `N/A`
- Recommended Recipient: `/implementation_engineer`
- Notes: both fixes are small. The next round can be a `Targeted Delta Review`
