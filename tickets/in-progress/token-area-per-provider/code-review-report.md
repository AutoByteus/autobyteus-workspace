# Code Review Report: token-area-per-provider (autobyteus-687)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc: `requirements-doc.md`; data contract `data-contract.md`
- Investigation Notes / Solution Revision Record: `investigation-notes.md` (not read in full), `solution-revision-record.md` (SR-018 to SR-022)
- Design Spec: `design-spec.md` (SR-022)
- Supplemental Task Artifacts: UI design, `/Users/normy/autobyteus_org/autobyteus-web-design`, commit `6d1adf32`, `tickets/done/token-area-687/ui-ux-spec.md` and `ui-copy.md`
- Relevant Solution Revision IDs: SR-022
- Design Review Report: `design-review-report.md`; relevant revision ARCH-REV-003 (pass)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md`; IR-002 (after IR-001)
- Code Review Revision Record: `code-review-revision-record.md`; current ID `CRR-002`
- Current Review Round: 2; Review Scope: `Targeted Delta Review`; Prior Review Round Reviewed: 1 (CRR-001, `Full Review`)
- Review Scope Evidence: `git diff 94cc655350 HEAD` has two web source files, one spec and the two implementation documents. All of it is within CR-687-001 and CR-687-002. No spine, shared interface or data shape changed; `UsageMoney` and `moneyFigures` give the same as before
- Trigger: IR-002, both findings of CRR-001 fixed
- Latest Authoritative Round: 2
- API/E2E, delivery and failure-origin fields: `N/A`

## Routing Classification Review

- Task size `Large`, architectural risk `High`; route `Implementation Review`; independent source review required: `Yes`
- Classification correction required: none

## Review Scope

- Round 2: commit `5932b76a2f` and the changed handoff (HEAD `a4c8242105` adds documents only)
- Round 1, carried forward: `git diff 13324d3376`, code at `0cff88fece`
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
| UC-005 | Confirmed | `statistics-provider`, analytics provider, Settings pages match C-6. Round 2: click on Est. cost → `toggleSort` → `compareRows` → `compareMoney` → rows in the order of the amounts shown | - |
| UC-006 | Confirmed | Partial-stream path, page sums, `mixed`, second summary schema and dropped queries are gone; no reader left | - |
| UC-007 | Confirmed | `keep()` takes only a higher `revision` | - |
| UC-008 | Confirmed | `RunStatusFeed` gives one usage notice per held run after a reconnect; `viewReplaced` after a snapshot | - |
| UC-009 | Confirmed | Latest prompt stays the agent's own, also with delegated runs; marks unchanged | - |

## Supported Product Scenario And Reachability Gate

| Scenario ID | IDs | Kind | Actor | Goal | Entry | Shape | Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-005 | User | A person looking back at past work | "Which run was it?": find the expensive run | Settings → Token Statistics → Run details → click Est. cost | Normal | `toggleSort` → `compareRows` → `sortedRows` | Runs in the order of the amounts shown | UI spec UXJ-4 and E-8 ("each can be sorted"); requirements DEC-003 | Supported Normal Scenario | Use |
| S-2 | UC-003 | User | A person who stops a run while Claude works | The run ends | Stop a run | Normal | `terminate` → `cleanupSessionResources` | No wrong billing is stored | Code | Supported Normal Scenario | Investigate |
| C-1 | Engineering contract | Contract | - | Tests changed are in the plan's groups | TESTING.md, "Using the test catalog" | Normal | - | Plan names every group touched | TESTING.md | Supported | Use |

### Candidate Finding And Mechanism Gate

All are from round 1. Round 2 has no new candidate.

| Candidate | Observation | Scenario | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-1 | Sort by Est. cost reads only the billed amount | S-1 | Anyone on Claude Max or ChatGPT, and everyone for runs from before the update (all are "Billing unknown"). No coincidence | All such rows get −1 and fall back to the row ID; the order ignores the amounts and does not change with the direction | Probe in round 1 | Promote | This ticket (the change caused it) | CR-687-001, resolved in `5932b76a2f` |
| CAND-2 | Two catalog groups with changed tests are not in the plan | C-1 | Structure, none needed | A later reader of the plan does not run them | `test-catalog:files` | Promote | This ticket | CR-687-002, resolved in the handoff |
| CAND-3 | `ClaudeCallUsageTracker` reads the billing after awaiting the context read, when `openProcess` can be `null` | S-2 | - | Not reached: on terminate the listeners go in the same step as the process, so no event is delivered; a process exit is told only after the pending frame is done (`runPump`) | `claude-session-cleanup.ts`, `claude-session-process.ts` | Reject | - | Not reachable |
| CAND-4 | `groupFigures` takes the cache state of the first row when no row has a rate | UC-005 | - | "—" or "Not reported" for a group of both; both are true of a part | `usageFormatting.ts` | Reject | - | No rule broken |
| CAND-5 | The page adds up rows in `groupFigures` | UC-005 | - | One answer only; reads nothing else | `data-contract.md` C-6 allows it | Reject | - | Approved |
| CAND-6 | `storedUnitRunsOf` has a silent empty default | UC-002 | - | The composition passes the real one | `collaboration-composition.ts` | Reject | - | No wrong behavior in production |

## Differences From The Design

I checked the eleven rows of the handoff's list. The judgment holds: none changes approved behavior. A missing `apiKeySource` gives "Billing unknown", which is what REQ-007 asks when the runtime does not tell. The additional prices follow REQ-008.

The sort now goes further than the UI reference's code, which reads the billed amount only. It follows the reference's text (E-8: each column can be sorted), and billed runs keep the reference's order.

## Structural / Design Checks

Rechecked in round 2: categories 1, 4, 5, 7, 8 and 11 for the changed files. The other rows are carried from CRR-001.

| Check | Cat. | Result | Evidence | Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | `compareMoney`: first kind that differs decides, in the shown order; missing is −1, so below $0; nothing is added up. Direction and tie by row ID as before; other columns unchanged. Other paths carried from CRR-001 | - |
| Behavior-defining supplements | 1 | Pass | E-8 and UXJ-4 hold. Texts of `ui-copy.md` compared in both languages: equal | - |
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
| No duplication | 4 | Pass — deviation recorded, reason holds | `groupFigures`, `data-contract.md` C-6. Order of the kinds: `moneyFigures` and `compareMoney` read one list | - |
| Empty indirection | 4 | Pass | None added | - |
| Authoritative Boundary Rule | 4 | Pass | Tables are read only through `TokenUsageRunStore` and the analytics repository | - |
| Dependency graph | 5 | Pass | `check:module-cycles --ticket`, run by me at `bb57201be5`: 0 new pairs, 3 old pairs gone, exit 0; by the engineer at `5932b76a2f`: 0 new pairs, the same 8 notes. The fix adds no import edge between files. The 8 review notes are edges inside existing groups; the handoff accepts them with reasons, and none is a forbidden edge of the design | - |
| Visible dependencies | 5 | Pass | Resolver, feed and readers get theirs by constructor | - |
| Interface clarity | 6 | Pass | One agent, one Team, one Org query, each with its own ID | - |
| Separation, file responsibility | 7 | Pass | - | - |
| File placement | 7 | Pass | - | - |
| Layout | 7 | Pass | - | - |
| Naming | 8 | Pass | Glossary: runtime model, billing, earlier usage | - |
| Patch-on-patch | 9 | Pass | - | - |
| Test scenarios | 11 | Pass | Four new sort cases through the column's button, in both directions: each kind alone, and a mix with $0 and no money | - |
| Fixtures | 11 | Pass | `test-support/usageFigures.ts`, server helpers | - |
| No stale tests | 11 | Pass | Removed specs cover removed behavior; the statistics cases are in the GraphQL e2e | - |
| Plan: tests outside the groups | 11 | Pass | Checked by me with `test-catalog:files`: all 97 changed test files are in the plan's groups. Only helpers, fixtures and probes are outside; they belong to no group | - |
| Plan: folder and name of new tests | 11 | Pass | 20 added tests and helpers; each in its feature's folder | - |
| Catalog | 11 | Pass | `check:test-catalog`: 3,727 files, 65 groups, OK (round 1); passed again for the engineer. No test file was added in round 2 | - |
| API/E2E readiness | 11 | Pass | - | - |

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
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | - (CR-687-001 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | - |
| 3 | Data-Flow Spine | 10 | - |
| 4 | Ownership And Boundaries | 10 | - |
| 5 | Dependency Graph | 10 | - |
| 6 | API / Interface Clarity | 10 | - |
| 7 | Separation And Placement | 10 | - |
| 8 | Naming And Readability | 10 | - |
| 9 | No Compatibility / Legacy | 10 | - |
| 10 | Cleanup | 10 | - |
| 11 | Tests And API/E2E Readiness | 10 | - (CR-687-002 resolved) |

Overall: 10. Pass bar (9.2 in every category): met. Categories 2, 3, 6, 9 and 10 are carried from CRR-001. A 10 means no open finding, not that everything was run: see Residual Risks.

## Findings

None open. CR-687-001 (`High`) and CR-687-002 (`Low`) are resolved; their evidence is in `code-review-revision-record.md`, CRR-002.

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Pass`

## Recommended Recipient

- `/api_e2e_engineer`; then an informational note to `/implementation_engineer`

## Residual Risks

- The changed sort was seen in component tests only, not in a running app
- Live suites with paid models were changed and not run, by the founder's limit. The handoff lists them
- Whole suites and the `server-lifecycle` e2e files were not run
- OpenAI and Gemini prices were not compared again by me; the engineer read their pages today
- I ran no tests in round 2. Test results other than the ones named here are the engineer's
- AC-013 is the founder's own check in the desktop app

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: 10; no category below 10; no `Low` finding passed with
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: reviewed code `5932b76a2f`, base `13324d3376`
