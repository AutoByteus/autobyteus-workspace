# Architecture Review Revision Record: autobyteus-1083

The latest `design-review-report.md` is authoritative. This record holds the baseline and later changes.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / architecture design complete, 2027-01-02 | SR-004, SR-003 | N/A | Fail (`Design Impact`) | 9.5; 8 (Data-Flow Spines, Dependency Graph) | DR-001, DR-002, DR-003, DR-004 |
| ARCH-REV-002 | 2 / the answer to ARCH-REV-001 | SR-005 | Fail 9.5 | Pass | 9.9; 9.5 (Ownership Overlap And Reuse, Dependency Graph) | DR-003, DR-005 open (Low); DR-001, DR-002, DR-004 resolved |
| ARCH-REV-003 | 3 / nothing slides, the row's click unfolds (delta only) | SR-006 | Pass 9.9 | Fail (`Design Impact`) | 9.6; 7 (Design Walk) | DR-006 new (High); DR-003, DR-005 open (Low) |
| ARCH-REV-004 | 4 / the answer to ARCH-REV-003 | SR-007 | Fail 9.6 | Pass | 10; 10 | DR-003, DR-005, DR-006 resolved; none open |

## Revision Entries

### ARCH-REV-001 — Who keeps the data fresh, and two pieces on the wrong side

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1083-app-builder-page/tickets/in-progress/autobyteus-1083-app-builder-page/design-review-report.md`
- Review round and trigger: 1, architecture design complete
- Triggering role, report path, and finding IDs: `/solution_designer`, `design-spec.md`, none
- Relevant solution revision IDs: `SR-004`, `SR-003`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What baseline was established: behavior basis, data contract, persisted data, order of the stops on delete, sending into an existing conversation and the completeness of step 1 hold against
  the code at `6db0e7a26c`. Not held: three spines do not say who reads and retains their data; two planned files close new dependency circles

#### Prior Finding Resolution

None.

- New or remaining finding IDs: DR-001 (Medium), DR-002 (Medium), DR-003 (Low), DR-004 (Low)
- Material classification changes: none; `Large`, `High`
- Score change and the findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: DS-001b and DS-006 were read and not run; see Residual Risks in the report
- Evidence a later round can reuse while the base is unchanged: the module-cycles runs (as designed: two new pairs; with the move of DR-002: none)

### ARCH-REV-002 — Data has owners, the circles are gone

- Canonical design review report: the same file
- Review round and trigger: 2, SR-005
- Triggering role, report path, and finding IDs: `/solution_designer`, `design-spec.md`, DR-001 to DR-004
- Relevant solution revision IDs: `SR-005`
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Pass`
- What changed in the review result: the three spines without an owner at their start have one; the dependency check passes; base unchanged (`6db0e7a26c`, `origin/personal` has not moved)

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| DR-001 | Open, Medium | Resolved | SR-005, "Who Reads And Holds The Data"; DS-001b, 002, 003, 005 | Checked against `projectTaskStore` (re-reads loaded lists when the feed connects), `runTreeStore.hold`, `RunSectionPanel` (reads and polls the history only while the menu is open, so `retain()` is right to cover it), and the phone's reads of the app list |
| DR-002 | Open, Medium | Resolved | SR-005, Dependency Rules, file mapping | module-cycles with new stubs, `buildersOf.ts` of its own: exit 0, no new pair, no larger group |
| DR-003 | Open, Low | Open, Low, narrower | SR-005, "The open conversation of an app" | One rule, one owner. "Handed out last" has no field: `TaskRootView` carries no time |
| DR-004 | Open, Low | Resolved | SR-005, Change Scope | The three documents are listed |

- New or remaining finding IDs: DR-003 (Low), DR-005 (Low, new: three edges missing in the table)
- Material classification changes: none; `Large`, `High`
- Score change and the findings behind it: 9.5 to 9.9; Data-Flow Spines 8 to 10 (DR-001), Dependency Graph 8 to 9.5 (DR-002 resolved, DR-005), Owner-To-File Mapping 9.5 to 10 (DR-004)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: DS-001b and DS-006 were read and not run; two notes for `readOpenConversation` under Residual Risks

### ARCH-REV-003 — Folding is not always told from finishing

- Canonical design review report: the same file
- Review round and trigger: 3, SR-006, a small delta (REQ-018, REQ-019, AC-021 to AC-024, DEC-015, DEC-016)
- Triggering role, report path, and finding IDs: `/solution_designer`, `design-spec.md` "Folding And The Row's Click (SR-006)", none
- Relevant solution revision IDs: `SR-006`
- Prior authoritative decision: `Pass` (ARCH-REV-002)
- Current authoritative decision: `Fail`
- What changed in the review result: the state in the store, the rows kept mounted, the row's click, `open-run`, the marking and `aria-expanded` hold against the code at `ad24a755b4`. The CSS rule
  doesn't when a member of the team has handed work on

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| DR-003 | Open, Low | Open, Low | None in SR-006 | `design-spec.md` still says "the one handed out last"; the implementation's document `agent_builder.md` already says the highest key |
| DR-005 | Open, Low | Open, Low | None in SR-006 | Two edges of the same kind come with SR-006 |

- New or remaining finding IDs: DR-006 (High, new), DR-003 (Low), DR-005 (Low)
- Material classification changes: none; `Large`, `High`
- Score change and the findings behind it: 9.9 to 9.6; Design Walk 10 to 7 (DR-006)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the rule was tried on rows with the product's attributes in Chrome, not in the built page; AC-021's browser check covers that
- Evidence a later round can reuse: the six situations in DR-006's table

### ARCH-REV-004 — A fold is told from a finish

- Canonical design review report: the same file
- Review round and trigger: 4, SR-007
- Triggering role, report path, and finding IDs: `/solution_designer`, `design-spec.md`, DR-003, DR-005, DR-006
- Relevant solution revision IDs: `SR-007`
- Prior authoritative decision: `Fail` (ARCH-REV-003)
- Current authoritative decision: `Pass`
- What changed in the review result: the three open findings are resolved; nothing else in the design changed

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| DR-006 | Open, High | Resolved | SR-007, "No motion" (3), "Folding told from finishing", test guidance | The rule is the one that passed all six situations in Chrome in round 3; as written, with `:deep(...) > ...`, the product's Vue compiler gives the intended selector. Depth 0 to 7 is deeper than the tree goes in use |
| DR-003 | Open, Low | Resolved | SR-007, `design-spec.md:229` | "the one with the highest Task key" |
| DR-005 | Open, Low | Resolved | SR-007, Dependency Rules | The edges of `builtAppsStore`, `useApplicationLinks`, `BuilderWorkRows` and `AgentWorkspaceSurface` are listed |

- New or remaining finding IDs: none
- Material classification changes: none; `Large`, `High`
- Score change and the findings behind it: 9.6 to 10; Design Walk 7 to 10 (DR-006), Ownership Overlap And Reuse 9.5 to 10 (DR-003), Dependency Graph 9.5 to 10 (DR-005)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the rule in the built page, covered by AC-021's browser check; the Residual Risks of the report
