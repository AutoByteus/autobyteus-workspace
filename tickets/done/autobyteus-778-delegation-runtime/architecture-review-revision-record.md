# Architecture Review Revision Record — autobyteus-778

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete | SR-003, SR-004 | N/A | Fail (Design Impact) | 9.1; 8 (categories 5, 6, 7, 8) | AR-001..AR-009 |
| ARCH-REV-002 | Round 2 / Design revision + founder's requirements change | SR-005 | Fail (Design Impact) | Fail (Design Impact) | 9.8; 8 (category 11) | AR-001..AR-009 resolved; AR-010, AR-011 new |
| ARCH-REV-003 | Round 3 / Design-only revision | SR-006 | Fail (Design Impact) | Pass | 10; 10 | AR-010, AR-011 resolved |
| ARCH-REV-004 | Round 4 / Founder's requirements change after Pass | SR-007 (de31ee9504 + 9880a14cfa) | Pass | Pass | 10; 10 | AR-012 (Low) raised and resolved |

## Revision Entries

### ARCH-REV-001 — Initial review of the runtime-choice design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/design-review-report.md`
- Review round and trigger: round 1; handoff-architecture-review.md (SR-004), commit `e0d228554b`, base `a8d348cd22` (no drift).
- Triggering role, report path, and finding IDs: Solution Designer; design-spec.md; none prior.
- Relevant solution revision IDs: SR-003 (requirements), SR-004 (design).
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail — Design Impact.
- What changed / baseline: baseline established. Behavior basis confirmed for UC-001..013. Module graph built (ts.preProcessFile; one pre-existing 77-module SCC; the one new module edge stays inside it).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium, cat 6), AR-002 (Medium, cat 5), AR-003 (Medium, cat 7), AR-004 (Medium, cat 5), AR-005 (Medium, cat 5), AR-006 (Medium, cat 8), AR-007 (Low, cat 2), AR-008 (Low, cat 3), AR-009 (Low, cat 11).
- Material classification changes: none (Large / High confirmed).
- Score change: baseline 9.1.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: MCP acceptance of nested free-form `settings` (escalation trigger); readOne latency.

### ARCH-REV-002 — Revision after ARCH-REV-001, with the founder's `runtime_model` change

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/design-review-report.md`
- Review round and trigger: round 2; handoff-architecture-review.md (SR-005), commit `4b7b7d99f3`, base `a8d348cd22` (no drift; round-1 module graph reused).
- Triggering role, report path, and finding IDs: Solution Designer; design-spec.md "Review Findings Resolution (ARCH-REV-001)"; AR-001..AR-009.
- Relevant solution revision IDs: SR-005 (requirements change approved by the founder, DEC-009; design revision).
- Prior authoritative decision: Fail — Design Impact.
- Current authoritative decision: Fail — Design Impact.
- What changed: swap rule removed (UC-006); input renamed `runtime_model`; behavior basis re-confirmed (member > whole > today; REQ-006 read "as the delegation would see it"). Spines DS-001, DS-003 and DS-006 redrawn in call order. Prior findings rechecked first, each against code. Old-option wording grepped (swap, runtime_choice, chooseInRun, ChoiceLaunch, copy): only history lines remain.

#### Prior Finding Resolution

| Finding | Prior severity | Status | Evidence |
| --- | --- | --- | --- |
| AR-001 | Medium, cat 6 | Resolved | Call-time lookup with Principle 13 conditions and a refusal when absent; process-run-supervisor.ts in the mapping; service:376 |
| AR-002 | Medium, cat 5 | Resolved | The checker owns "offered" from facts built from `offeredModels` (service:278, 296) |
| AR-003 | Medium, cat 7 | Resolved | Required `choice` + `chooseOnSnapshot`; order lookup → `placementInFolder` → apply; one call per distinct context |
| AR-004 | Medium, cat 5 | Resolved | Team read through the root's `inRunPlacementAt` and `choiceTargetOf…` |
| AR-005 | Medium, cat 5 | Resolved | GLOSSARY.md entries; `ChosenLaunchRequest`; no "copy" in texts |
| AR-006 | Medium, cat 8 | Resolved | Statistics, presentation, Overview, Decisions listed |
| AR-007 | Low, cat 2 | Resolved | Frozen copies keep their own list |
| AR-008 | Low, cat 3 | Resolved | One name |
| AR-009 | Low, cat 11 | Resolved | dist in the mapping; transport check step 0 |

- New or remaining finding IDs: AR-010 (Medium, cat 11: the in-run path names no source for the checker's routing state; null routing facts on the catalog path undecided); AR-011 (Low, cat 6: `agent-execution → available-agent-runtimes` is a new module edge, recorded as existing).
- Recurring findings: none.
- Material classification changes: none (Large / High confirmed).
- Score change: 9.1 → 9.8; category 11 from 9.5 to 8 (AR-010 new), category 6 from 8 to 9.5; categories 2, 3, 5, 7, 8 to 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: MCP acceptance of nested `settings` (step 0); the standalone application host refuses every `runtime_model` (not in the requirements; loud, removes nothing).

### ARCH-REV-003 — Revision after ARCH-REV-002 (one routing reading on both paths)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/design-review-report.md`
- Review round and trigger: round 3; handoff-architecture-review.md "SR-006 update", commit `8cf7ea1255`, base `a8d348cd22` (no drift).
- Triggering role, report path, and finding IDs: Solution Designer; design-spec.md "Review Findings Resolution (ARCH-REV-002)"; AR-010, AR-011.
- Relevant solution revision IDs: SR-006 (design only; requirements unchanged since SR-005).
- Prior authoritative decision: Fail — Design Impact.
- Current authoritative decision: Pass.
- What changed: DS-002/003 now pass the delegation's one `openDelegation()` reading to the checker, opened by the resolver (catalog) or `chooseOnSnapshot` after matching (in-run); the checker holds `PROCESS_RUNTIME_EXHAUSTION`; a complete routing-rule table (off / on with facts / on with null facts / read failure); composition, interface and dependency rows updated; walk and step 4 tests cover both paths. Diff 4b7b7d99f3..8cf7ea1255 read in full; cited lines verified.

#### Prior Finding Resolution

| Finding | Prior severity | Status | Evidence |
| --- | --- | --- | --- |
| AR-010 | Medium, cat 11 | Resolved | Checker routing rule; model-router.ts:123-135, 157-170; collaborator-launch-resolver.ts:113, 325-327; launch-fallback-ports.ts:39-41; collaborator-admission.ts:164-169; admission → model-routing types edge already exists |
| AR-011 | Low, cat 6 | Resolved | Both new module edges recorded (A24) |

- New or remaining finding IDs: none.
- Recurring findings: none.
- Material classification changes: none (Large / High).
- Score change: 9.8 → 10.
- Recommended recipient: Implementation Engineer; informational notice to Solution Designer.
- Remaining risks or uncertainty: MCP acceptance of nested `settings` (sequence step 0, escalation trigger); in-run choices with routing on wait for the facts read (≤ 40 s); the standalone application host refuses every `runtime_model`.

### ARCH-REV-004 — Requirements change after the Pass: Model Routing off with `runtime_model` (DEC-010)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/design-review-report.md`
- Review round and trigger: round 4; handoff-architecture-review.md "SR-007 update", commit `de31ee9504`, base `a8d348cd22` (no drift).
- Triggering role, report path, and finding IDs: Solution Designer; design-spec.md "Requirement Change Impact (SR-007)"; none open.
- Relevant solution revision IDs: SR-007 (founder-approved requirements change DEC-010, quoted; design revision).
- Prior authoritative decision: Pass.
- Current authoritative decision: Pass.
- What changed: the resolver skips `openDelegation()` when a choice is given. The checker takes no routing reading and holds no exhaustion port. Neither `chooseOnSnapshot` nor the admission touches routing. The Model Routing files and web routing pages are dropped from the change. I read the design and requirements diff 8cf7ea1255..de31ee9504 in full. I walked today's routing-off path in the resolver (no router call, no exhaustion, no history/node fallback, no draft), and the use of `routerState` (peer receiver only).

#### Prior Finding Resolution

| Finding | Prior status | Status now | Evidence |
| --- | --- | --- | --- |
| AR-010 | Resolved (SR-006) | Resolved by construction (DEC-010) | Neither path reads routing with a choice |
| AR-006 | Resolved (SR-005) | Withdrawn rows; not reopened | `delegator` never reaches the decision log or router (no draft when `modelRoutingOn` is false) |
| AR-001..005, 007..009, 011 | Resolved | Unchanged | — |

- New or remaining finding IDs: AR-012 (Low, cat 8: `routing-decision-draft.ts` "keep" must handle `delegator` in `decisionSourceOf` to type-check). Resolved in this round by commit 9880a14cfa (Modify row; invariant error for `delegator`); the implementation engineer raised it at the same time.
- Recurring findings: none.
- Material classification changes: none (Large / High).
- Score change: 10 → 10 (AR-012 resolved before the result).
- Recommended recipient: Implementation Engineer; informational notice to Solution Designer.
- Remaining risks or uncertainty: none new; step 0 passed (3/3); the standalone application host refuses every `runtime_model`.
