# Architecture Review Revision Record

The latest [design-review-report.md](design-review-report.md) is authoritative. This record keeps the history of the rounds.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, handoff of part 1 | SR-047 | N/A | Fail | 9.2; 8 (categories 2, 3, 6, 11) | AR-001 to AR-009 |
| ARCH-REV-002 | Round 2, revised design | SR-048 | Fail | Fail | 9.5; 8 (categories 2, 5, 11) | AR-001 to AR-009 resolved; AR-010 to AR-012 new |
| ARCH-REV-003 | Round 3, revised design | SR-049 | Fail | Pass | 9.95; 9.5 (category 1) | AR-010 to AR-012 resolved; AR-013 new (`Low`) |
| ARCH-REV-004 | Round 4, new rule for test chats | SR-051 | Pass | Fail | 9.4; 7 (category 1) | AR-013 resolved; AR-014 and AR-015 new (`Medium`); AR-016 new (`High`) |
| ARCH-REV-005 | Round 5, the user's decision on what stays | SR-053 | Fail | Pass | 9.95; 9.5 (category 1) | AR-014 to AR-016 closed; AR-017 new (`Low`) |
| ARCH-REV-006 | Round 6, test chats stay too | SR-054 | Pass | Pass | 9.95; 9.5 (category 10) | AR-017 closed; AR-018 new (`Low`) |
| ARCH-REV-007 | Round 1 of part 3, the page Agent Builder | SR-085 | Pass (part 1) | Fail | 9.5; 8 (categories 6, 7) | AR-019 to AR-021 new (`Medium`); AR-022, AR-023 new (`Low`) |
| ARCH-REV-008 | Round 2 of part 3 | SR-086 | Fail | Pass | 9.95; 9.5 (category 6) | AR-019 to AR-023 resolved; AR-024 new (`Low`) |

## Revision Entries

### ARCH-REV-001 — First review of the evaluation instance tools

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 1, Solution Designer's handoff of part 1
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review.md](handoff-architecture-review.md), none
- Relevant solution revision IDs: SR-047
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the behavior basis is confirmed and the main decisions hold. Open are missing dependency edges, the reading of chat IDs, the file-tool protection, the instance's environment, the forced stop, the meaning of "the run has ended", and a key that cannot be put in.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 to AR-007 (`Medium`), AR-008 and AR-009 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the findings behind it: first scorecard, 9.2
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Linux, Windows and real added accounts are untried; no build, test suite or live vendor call was run in this review

### ARCH-REV-002 — All first findings resolved, three new ones from the revision

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 2, the design revised after ARCH-REV-001
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review.md](handoff-architecture-review.md), AR-001 to AR-009
- Relevant solution revision IDs: SR-048
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: the nine findings are resolved. The parts added for AR-004, AR-006 and AR-007 bring one new problem each.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-048 | Every import with file and spine step; graph check with stub files: exit 0 |
| AR-002 | Open | Resolved | SR-048, E-50 | `RunRecords` in DS-002 and DS-004; team trees named; stored Codex folder |
| AR-003 | Open | Resolved | SR-048 | The row is gone; NA-8 says what protects the files |
| AR-004 | Open | Resolved | SR-048, E-51 | Table with seven steps and one order; one gap in it is AR-012 |
| AR-005 | Open | Resolved | SR-048, E-50 | 20 s, then the process tree, also in the start sweep |
| AR-006 | Open | Resolved | SR-048, E-49 | Stored fact and table; the writers of `terminatedAt` checked in the code; its owner is AR-010 |
| AR-007 | Open | Resolved | SR-048 | The start goes on, `keysNotCopied`, test-only keys left out; the order of the keys is AR-011 |
| AR-008 | Open | Resolved | SR-048 | Both documents in the file mapping |
| AR-009 | Open | Resolved | SR-048 | Header corrected |

- New or remaining finding IDs: AR-010, AR-011, AR-012 (`Medium`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the findings behind it: 9.2 to 9.5. Categories 1, 3, 6 and 9 rose to 10 (AR-009, AR-002, AR-001, AR-008). Category 5 fell to 8 (AR-010). Categories 2 and 11 stay at 8 (AR-012, AR-011)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Linux, Windows and real added accounts are untried; no build, test suite or live vendor call was run in this review

### ARCH-REV-003 — Pass

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 3, the design revised after ARCH-REV-002
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review.md](handoff-architecture-review.md), AR-010 to AR-012
- Relevant solution revision IDs: SR-049
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the three findings of round 2 are resolved; the design is ready for implementation

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-010 | Open | Resolved | SR-049 | `InstanceCaller` keeps the root and asks `RootHistory.stateOf`; the imports are gone; graph check exit 0 |
| AR-011 | Open | Resolved | SR-049, E-52 | Trial repeated: ordinary keys and working providers stored within 0.1 s; the silent ones refused after 15 s with their reason |
| AR-012 | Open | Resolved | SR-049, E-52 | Trial repeated: the user's own settings are there, the saved key and the app's own settings are not. All names the server reads were checked |

- New or remaining finding IDs: AR-013 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the findings behind it: 9.5 to 9.95. Categories 2, 5 and 11 rose to 10 (AR-012, AR-010, AR-011). Category 1 is at 9.5 (AR-013)
- Recommended recipient: `/implementation_engineer`, with a note to `/solution_designer`
- Remaining risks or uncertainty: Linux, Windows and real added accounts are untried; no build, test suite or live vendor call was run in this review

### ARCH-REV-004 — The new rule for test chats: right direction, three open points

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 4, the rule for test chats revised after CR-004
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review.md](handoff-architecture-review.md); CR-004 in [code-review-report.md](code-review-report.md)
- Relevant solution revision IDs: SR-051
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail`, `Design Impact` and one `Requirement Gap`
- What changed in the review result: only the rule for test chats was reviewed anew. Grok's private home and Claude's output folder are sound. The way the settings get into Grok's home, Codex's delete and the open approval for Antigravity's list are not.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-013 | Open | Resolved | SR-051 | The Change Scope now names only the settings that the environment table removes |

- New or remaining finding IDs: AR-014, AR-015 (`Medium`), AR-016 (`High`, `Requirement Gap`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the findings behind it: 9.95 to 9.4. Category 1 fell to 7 (AR-016), category 2 to 8 (AR-014), category 11 to 8 (AR-015)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: both trials ran on macOS without a sign-in; the image file in the Codex trial was placed by hand; Linux, Windows and a real renewal of the Grok sign-in are untried

### ARCH-REV-005 — Pass: the chat is deleted, a runtime's other files stay

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 5, the user's answer to DEC-040
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review.md](handoff-architecture-review.md), AR-014 to AR-016
- Relevant solution revision IDs: SR-053; SR-051 and SR-052 are withdrawn
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the design is SR-049's again, with `removeGrokPrompts` taken out and the limit approved by the user

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-014 | Open | Closed, no longer applies | SR-053 | No private Grok home and no linked settings in the design |
| AR-015 | Open | Closed by the user's decision | SR-053, DEC-040 | The sentence on Codex's delete is gone; Limits names the images |
| AR-016 | Open | Resolved | SR-053, DEC-040 | The user's words of 2026-12-30 in DEC-040; the limit is in AC-012 |

- New or remaining finding IDs: AR-017 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the findings behind it: 9.4 to 9.95. Categories 2 and 11 rose to 10 (AR-014, AR-015); category 1 to 9.5 (AR-016 closed, AR-017 new)
- Recommended recipient: `/implementation_engineer`, with a note to `/solution_designer`
- Remaining risks or uncertainty: the code without `removeGrokPrompts` does not exist yet; no build, test suite or live vendor call was run in this review

### ARCH-REV-006 — Pass: nothing is deleted in the runtimes' folders

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 6, the user's further decision on DEC-040
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review.md](handoff-architecture-review.md), none
- Relevant solution revision IDs: SR-054
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result: removing an instance is now: end its process, delete its folder. The parts that go were followed through the built code; nothing that stays uses them.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-017 | Open | Closed, no longer applies | SR-054 | Limits now says that chats and other files stay; the sentence on Grok's list is gone |

- New or remaining finding IDs: AR-018 (`Low`)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the findings behind it: 9.95, unchanged. Category 1 rose to 10 (AR-017), category 10 fell to 9.5 (AR-018)
- Recommended recipient: `/implementation_engineer`, with a note to `/solution_designer`
- Remaining risks or uncertainty: the code without these parts does not exist yet; no build, test suite or live vendor call was run in this review

### ARCH-REV-007 — First review of part 3: the web edges and the shared draft interfaces are not finished

- Canonical design review report: [design-review-report.md](design-review-report.md), rewritten for part 3
- Review round and trigger: round 1 of [design-spec-part-3.md](design-spec-part-3.md), Solution Designer's handoff
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review-part-3.md](handoff-architecture-review-part-3.md), none
- Relevant solution revision IDs: SR-085
- Prior authoritative decision: `Pass` for part 1 (ARCH-REV-006); none for this design
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the behavior basis is confirmed. The own file, the two sets of runs, the shared launch, the normal addresses and the order of Delete hold. Open are how the web store learns the mark, where the page's state stands, and what the shared draft interfaces do for a draft that is not open.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-018 | Open (`Low`, part 1) | Left with part 1 | - | Belongs to the delivered part 1; not checked again here |

- New or remaining finding IDs: AR-019 to AR-021 (`Medium`), AR-022 and AR-023 (`Low`)
- Material classification changes: part 3 is `Large` / `High`; confirmed
- Score change and the findings behind it: first scorecard for this design, 9.5
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no build, test suite, live vendor call, phone, Linux or Windows run in this review; the UI pictures were not compared

### ARCH-REV-008 — Pass: the web edges and the draft interfaces are finished

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 2 of [design-spec-part-3.md](design-spec-part-3.md), corrected after ARCH-REV-007
- Triggering role, report path, and finding IDs: Solution Designer, [handoff-architecture-review-part-3.md](handoff-architecture-review-part-3.md), AR-019 to AR-023
- Relevant solution revision IDs: SR-086
- Prior authoritative decision: `Fail`, `Design Impact`
- Current authoritative decision: `Pass`
- What changed in the review result: the two history reads tell the web store, the page's state has its own store, every editing rule takes its draft. The marks for starting leave New chat's store; only the launch sets them, so this holds.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-019 | Open | Resolved | SR-086 | Listing, DS-103, both queries and load actions; no other place writes rows from the server |
| AR-020 | Open | Resolved | SR-086 | `agentBuilderPageStore`; check for import circles repeated, also with the edges the stub files left out |
| AR-021 | Open | Resolved | SR-086 | `createRunDraftEditing({ isKept })`, the marks, the File Mapping, compared with `chatDraftStore.ts` and `chatLaunchService.ts` |
| AR-022 | Open | Resolved | SR-086 | Walk, interface table, File Mapping |
| AR-023 | Open | Resolved | SR-086 | Limits, E-66, walk |

- New or remaining finding IDs: AR-024 (`Low`)
- Material classification changes: none; `Large` / `High` confirmed
- Score change and the findings behind it: 9.5 to 9.95. Categories 1, 7 and 11 rose to 10 (AR-023, AR-021, AR-022); category 6 to 9.5 (AR-019, AR-020 resolved, AR-024 new)
- Recommended recipient: `/implementation_engineer`, with a note to `/solution_designer`
- Remaining risks or uncertainty: no build, test suite, live vendor call, phone, Linux or Windows run in this review; the UI pictures were not compared
