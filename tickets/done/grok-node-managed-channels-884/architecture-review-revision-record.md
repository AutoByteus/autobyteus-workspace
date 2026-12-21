# Architecture Review Revision Record

The latest [design-review-report.md](design-review-report.md) is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `Architecture Design Complete` | SR-001 | N/A | Fail, `Design Impact` | 9.6; 8 (categories 1 and 11) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2, SR-002 | SR-002 | Fail | Fail, `Design Impact` | 9.4; 7 (categories 1 and 2) | AR-001 to AR-003 resolved; AR-004, AR-005, AR-006 new |
| ARCH-REV-003 | Round 3, SR-003 | SR-003 | Fail | Pass | 9.95; 9.5 (category 11) | AR-004 to AR-006 resolved; AR-007 new (`Low`) |
| ARCH-REV-004 | Round 4, SR-006 | SR-004, SR-005, SR-006 | Pass | Pass | 9.95; 9.5 (category 10) | AR-007 resolved; AR-008 new (`Low`) |
| ARCH-REV-005 | Round 5, SR-007 | SR-007 | Pass | Fail, `Design Impact` | 9.8; 8 (category 11) | AR-008 resolved; AR-009 new (`Medium`) |
| ARCH-REV-006 | Round 6, SR-008 | SR-008 | Fail | Pass | 10.0; 10 | AR-009 resolved |

## Revision Entries

### ARCH-REV-001 — `Initial review of the latest Grok on nodes`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 1, the completed design
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); none
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the data contract, the persisted copies, ownership, dependencies and the two turn fixes hold. Two parts of UC-002 do not: stopping xAI's installer, and the node its update path and container test start from.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (`Medium`), AR-002 (`Medium`), AR-003 (`Low`)
- Material classification changes: none (`Medium`, `High`)
- Score change and the findings behind it: first score, 9.6
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: see Residual Risks in the report
- Note: `SR-002` was announced when this round was finished (the user corrected the channel and Switch rule for nodes). The next round reviews `SR-002`.

### ARCH-REV-002 — `One Switch rule for every install`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 2, SR-002
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); AR-001, AR-002, AR-003
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: the round 1 findings are resolved. Nodes now have two channels, and that brings two new problems on Grok 1.x: a restart can take the image's 2.x, and the channel can't be read from `grok --version`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-002 | DS-002 "stopping an install", REQ-010, AC-013, file mapping. It stops the process group, which ended the real script in my round 1 check. `signalProcessGroups` exists and fits |
| AR-002 | Open | Resolved | SR-002 | UC-002, UC-004, REQ-003, the example and the walk start from states that can occur. DEC-002 records that the user was told. The level file and the built-image check are described |
| AR-003 | Open | Resolved | SR-002 | Both documents and both comments are in the file mapping |

- New or remaining finding IDs: AR-004 (`High`), AR-005 (`High`), AR-006 (`Low`)
- Material classification changes: none
- Score change and the findings behind it: 9.6 to 9.4. Categories 10 and 11 are back at 10. Category 1 goes from 8 to 7 (AR-002 resolved, AR-005 new), category 2 from 10 to 7 (AR-004), category 9 from 10 to 9.5 (AR-006)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: how many nodes have a stale Grok cache is unknown; I did not look at a live node

### ARCH-REV-003 — `A restart never changes the version`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 3, SR-003
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); AR-004, AR-005, AR-006
- Relevant solution revision IDs: `SR-003`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the store now knows which image it has looked at, and the channel no longer depends on Grok's cache.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open | Resolved | SR-003 | `seenImage` with its missing, older-server and unreadable cases. The designer's prototype, run by me: cases A and B stay on 1.x, a later image is taken |
| AR-005 | Open | Resolved | SR-003 | `grokChannelOf` uses only `[unified]`; the unknown-channel failure is gone; the old `version.json` is in the unit and container tests |
| AR-006 | Open | Resolved | SR-003 | `user-installs.ts` and the e2e harness are in the mapping; null throws |

- New or remaining finding IDs: AR-007 (`Low`)
- Material classification changes: none
- Score change and the findings behind it: 9.4 to 9.95. Categories 1, 2 and 9 are back at 10; category 11 is 9.5 (AR-007)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: RK-001 (a signed-in 2.x turn on a node); see Residual Risks in the report

### ARCH-REV-004 — `No code for the old npm copies`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 4, SR-006 (user decision DEC-012), after the implementation passed code review (CRR-003)
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); none
- Relevant solution revision IDs: `SR-006`; `SR-004` and `SR-005` do not change the design
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result: Grok copies from npm are discarded by the existing rule for a missing copy. `earlierEntry` and its fallback go.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open | Resolved | IR-001 | `reconcileCommand` drops `seenImage` when the active image copy can't be read; test C passes, also after the removal |

- New or remaining finding IDs: AR-008 (`Low`)
- Material classification changes: none
- Score change and the findings behind it: 9.95 stays. Category 11 is back at 10, category 10 is 9.5 (AR-008)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: RK-001; the merge with 100 new base commits
- Note: not handed to implementation. The Solution Designer announced SR-007, which includes and replaces SR-006 (the user removes "Use previous version"). The next round reviews SR-007.

### ARCH-REV-005 — `No previous version, for all agent runtimes`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 5, SR-007 (user decision DEC-013), which includes SR-006
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); AR-008
- Relevant solution revision IDs: `SR-007`
- Prior authoritative decision: `Pass` (SR-006, not handed to implementation)
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: the removal, the shorter state and the one start rule hold. The replaced copy keeps its folder at a server start but loses the private Node it runs on.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-008 | Open | Resolved | SR-007 | The guidance no longer asks for old-layout copies; the mapping names the tests that go, and no fixture keeps the old layout |

- New or remaining finding IDs: AR-009 (`Medium`)
- Material classification changes: none
- Score change and the findings behind it: 9.95 to 9.8. Category 10 is back at 10; category 11 is 8 (AR-009)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: how often an agent starts before the start's reconcile is done was not timed on a node of this branch; RK-001

### ARCH-REV-006 — `An old copy keeps its Node`

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 6, SR-008
- Triggering role, report path, and finding IDs: Solution Designer, [design-spec.md](design-spec.md); AR-009
- Relevant solution revision IDs: `SR-008`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: a replaced copy and the private Node it runs on go together at the next start, also when a new server brings another pinned Node.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open | Resolved | SR-008 | "DS-002, the private Node", AC-016 and the walk. The five prototype cases and my own case pass on the implemented class ([evidence/arch-rev-006-checks.txt](evidence/arch-rev-006-checks.txt)) |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the findings behind it: 9.8 to 10.0. Category 11 is back at 10
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: RK-001; the merge with the new base commits
