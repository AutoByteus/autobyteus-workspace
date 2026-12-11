# Architecture Review Revision Record — autobyteus-774

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High) | SR-004, SR-005 | N/A | Fail (Design Impact) | 9.5; 8 (categories 10, 11) | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | Round 2 / SR-006 revision | SR-006 | Fail | Pass | 9.95; 9.5 (category 9) | AR-001..AR-004 resolved; AR-005 (Low) |

## Revision Entries

### ARCH-REV-001 — Initial review: two inventory and rule gaps

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`
- Review round and trigger: round 1; the Solution Designer's Architecture Design Complete handoff, 2026-12-11.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-design-complete.md`; none prior.
- Relevant solution revision IDs: SR-004, SR-005.
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact).
- Baseline established:
  - The behavior basis is confirmed.
  - The data contract and the persisted-data decisions are sound for the node. The reviewer checked them against this node's installed manifests and saved rows.
  - The dependency graph adds no module cycle. The service → resolver edge lies inside an existing module pair.
  - The routing classification holds.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, category 10): REST contract and binding of the removed routes, the ref helper and the host-service preview are missing from the inventory; AF-09 is mis-cited.
  - AR-002 (Medium, category 11): the member rule for model settings and the team Model change are undefined; rule 2 on members contradicts spec l.190/l.248; the "normal runs pin" basis is wrong; the `emptyModelLabel` condition is unstated.
  - AR-003 (Low, category 8): readiness-notice `slotLetsUserChoose` and the `nodeStore` edge are not named.
  - AR-004 (Low, category 2): the stored-row check is not recorded.
- Material classification changes: none (Large / High kept).
- Score change: baseline 9.5 overall; categories 10 and 11 at 8.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the suggestion on a single resolver call for `resourceName` (non-blocking).

### ARCH-REV-002 — Round 2: SR-006 resolves AR-001..AR-004; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`
- Review round and trigger: round 2; the Solution Designer's SR-006 revision, 2026-12-11.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-design-complete.md`; AR-001..AR-004.
- Relevant solution revision IDs: SR-006 (requirements unchanged since SR-004).
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass.
- What changed: the inventory is complete for the removed routes; the member saving rules are stated with walks; minor items are recorded. The resolver call moved to the service (the reviewer's suggestion). Base drift is unchanged (2 docs-only commits).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-006; AF-09 corrected, AF-20 | design-spec l.80, 325, 519, 615, 619-622, 726 name the contract, binding, host-service preview and ref-helper Remove; code lines re-checked |
| AR-002 | Open (Medium) | Resolved | SR-006; AF-21, AF-23; Shape Guidance W1–W6; Design Walk (a)–(c) | W5 matches spec l.190/l.248; walk (c) checked against overlay `:96-157`; `emptyModelLabel` drop checked against builder `:58-66,296-306` and service `:310-319`; spec marks the state text-only |
| AR-003 | Open (Low) | Resolved | AF-24; Dependency Rules l.511 | `slotLetsUserChoose` is removed in the l.674 row; the page → `nodeStore` edge is listed |
| AR-004 | Open (Low) | Resolved | AF-22; Data Contract Validation | Stored-row results and the agent-ID stability note are recorded |

- New or remaining finding IDs: AR-005 (Low, category 9). The standalone validator, the builder's second caller, and the service's mapping of a resolve failure to `PACKAGE_RESOURCE_UNAVAILABLE` are not written down. Change Scope l.108 still says "three additions". Implementation fixes these along the way.
- Material classification changes: none (Large / High).
- Score change: 9.5 → 9.95 overall. Categories 10 and 11 go from 8 to 10 (AR-001 and AR-002 resolved); categories 2 and 8 go from 9.5 to 10 (AR-004 and AR-003 resolved); category 9 goes from 10 to 9.5 (AR-005 new).
- Recommended recipient: `/implementation_engineer`; informational notice to `/solution_designer`.
- Remaining risks or uncertainty: R-001..R-005 as the design states. R-003 covers old llmConfig-only rows.

### ARCH-REV-003 — Round 3: SR-008 (credential readiness for Antigravity and Grok); Fail, Design Impact

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`
- Review round and trigger: round 3; the Solution Designer's SR-008 revision after code review failure origin CRR-002 (CR-005, High), from API/E2E API-REV-001 (API-06), 2026-12-11.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-design-complete.md` (Revision SR-008); `code-review-report.md` CR-005.
- Relevant solution revision IDs: SR-007 (requirements: release, REQ-017), SR-008 (design).
- Prior authoritative decision: Pass (ARCH-REV-002).
- Current authoritative decision: Fail (`Design Impact`).
- What changed: the adapter's `claude_process` becomes `runtime_sign_in {CLAUDE_AGENT_SDK | ANTIGRAVITY_CLI | GROK_BUILD}`, read through `AgentRuntimeSignInReader`, with cache key `[kind, runtimeKind]`. AF-25, R-006, Design Walk l.853-854 and Case 48 were added. The core change is verified: the reader is composed with every strategy, the notice has both commands, and Grok signed out reaches the new read.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-005 | Open (Low) | Resolved | implementation (`implementation-handoff.md` l.74); CRR-001 | `application-standalone-package-validator.ts:83-95` resolves with its own resolver; a resolve failure is `PACKAGE_RESOURCE_UNAVAILABLE` with `resourceName = localId` |

- New or remaining finding IDs:
  - AR-006 (Medium, category 11): for Antigravity signed out, the validator's availability step (`agy models`, `runtime-availability-service.ts:110-119`) returns `enabled: false, signedOut: true`. The validator turns that into `RUNTIME_NOT_AVAILABLE` (`validator.ts:88-97`) before the adapter is reached, so the notice says "install", not `agy` sign-in. This contradicts walk l.853 and the launch rule in `launch-usability-check.ts:222-228`. Preferred fix: map `availability.signedOut` → `SIGN_IN_REQUIRED` in the validator and add the file-mapping row and test. Also correct l.853 and Case 48's "Notice it by".
  - AR-007 (Low, category 11): R-006 does not count the existing `agy models` runs (availability and catalog). The sign-in read is a third run per check, including during startup `prepare`.
- Material classification changes: none (Large / High).
- Score change: 9.95 → 9.82 overall. Category 9 goes from 9.5 to 10 (AR-005 resolved); category 11 goes from 10 to 8 (AR-006, AR-007).
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: on a relayed node, Antigravity reads as signed out (consistent with normal runs); a possible follow-up is a cause of its own for "cannot run relayed".

### ARCH-REV-004 — Round 4: SR-009 resolves AR-006, AR-007; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page/tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`
- Review round and trigger: round 4; the Solution Designer's SR-009 revision for ARCH-REV-003, 2026-12-11.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-design-complete.md` (Revision SR-009); AR-006, AR-007.
- Relevant solution revision IDs: SR-009 (requirements unchanged).
- Prior authoritative decision: Fail (ARCH-REV-003).
- Current authoritative decision: Pass.
- What changed: the validator maps `availability.signedOut` to `RUNTIME_AUTHENTICATION_UNAVAILABLE` + `SIGN_IN_REQUIRED` (new file-mapping row with a unit test). The walks follow the validator's whole sequence. AF-26 was added; R-006 was corrected; R-007 was added; Case 48 was widened.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open (Medium) | Resolved | SR-009; AF-26; design-spec l.645, l.855-856; Case 48 | Checked against `validator.ts:86-97`, `runtime-availability-service.ts:18-22,110-119`, `launch-usability-check.ts:222-228`, `applicationLaunchReadinessNotice.ts:12-17,46`; the Keep row l.644 no longer covers the validator |
| AR-007 | Open (Low) | Resolved | SR-009; R-006 l.826, R-007 l.827 | Counts the availability and catalog runs plus the startup prepare |

- New or remaining finding IDs: none.
- Material classification changes: none (Large / High).
- Score change: 9.82 → 10. Category 11 goes from 8 to 10.
- Recommended recipient: `/implementation_engineer`; informational notice to `/solution_designer`.
- Remaining risks or uncertainty: R-006, R-007 as the design states.
