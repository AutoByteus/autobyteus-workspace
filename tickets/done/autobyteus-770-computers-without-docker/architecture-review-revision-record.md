# Architecture Review Revision Record — autobyteus-770

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete for T-1 (macOS) | SR-005 (SR-004 baseline) | N/A | Fail (Design Impact) | 9.3; 8 (categories 5, 6, 11) | AR-001…AR-008 |
| ARCH-REV-002 | Round 2: SR-006 answers ARCH-REV-001 | SR-006 | Fail (Design Impact) | Pass | 10; 10 | AR-001…AR-008 resolved |
| ARCH-REV-003 | Round 3: SR-007, the engine's short folder (CRR-001 F-1) | SR-007 | Pass | Pass | 10; 10 | none |

## Revision Entries

### ARCH-REV-001 — Initial review of T-1: sound core, four Medium gaps

- Canonical design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md`
- Review round and trigger: round 1; Solution Designer handoff `handoff-architecture-review-SR-005.md` (2026-12-11), branch @ `57546c22ee`
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md`; N/A
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result or what baseline was established:
  - **Verified as sound:** the two queues and their order (`ensureRunning` and `stop` enqueued only inside `serialized` steps; no engine-queue item waits on the manager's tail); `onStopped` as a generic notification; the composition move (`stopAll` still precedes `computers.release`); contract v3 with the role-derived container rule; removal of the Docker Desktop path; the isolation (P-3).
  - **Module graph** (madge @ `57546c22ee`): `extensions` imports only `distribution`, so the new edge `computers → extensions` closes no cycle.
  - **Base drift:** 81 commits, none in the touched source folders.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, category 11): the not-offered refusal depends on a catalog entry in memory.
  - AR-002 (Medium, category 11): the package's install/update lifecycle is undesigned for the node's stop and for a failed Update.
  - AR-003 (Medium, category 6): the planned dependency graph is not explicit.
  - AR-004 (Medium, category 5): `updateOf` keeps a third copy of the availability rule.
  - AR-005 (Low, category 11): the walk row on removing a starting record is inaccurate.
  - AR-006 (Low, category 7): the "updating" refusal message is unreachable from `unavailable()`.
  - AR-007 (Low, category 9): the migration's folder name and prerequisite.
  - AR-008 (Low, category 1): stale "rootless" wording.
- Material classification changes: N/A
- Score change and the resolved or new findings behind it: baseline 9.3. Categories 5, 6 and 11 are at 8; categories 1, 7 and 9 are at 9.5.
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: U-5 (folders on other volumes under `/Volumes`) needs one API/E2E check; the 752 starting-removal race is unchanged.

### ARCH-REV-002 — Round 2: SR-006 resolves every finding

- Canonical design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md`
- Review round and trigger: round 2; the Solution Designer's SR-006 (2026-12-11), branch @ `55ff9c5bf7`
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` ("SR-006 changes"); AR-001…AR-008
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Fail (Design Impact), 9.3
- Current authoritative decision: Pass
- What changed in the review result: every finding was verified in the current design and against the code. The base is unchanged, so the module graph is carried from ARCH-REV-001. One new premise, MP-4 (Install clicked during the start sweep), is contrived; it is recorded as an implementation note, not a finding.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium, cat. 11) | Resolved | SR-006 C-3 refusal rule | The ordered rule: container decided locally (`runsInContainer` is a launch fact); one `refreshCatalog: true` fetch when no item (bounded 10 s); `verified` → PLATFORM_NOT_SUPPORTED "does not offer", otherwise ENGINE_UNAVAILABLE "cannot be read now". Walk rows cover a Mac, a Docker node and Linux/Windows/Intel Mac, online and offline. |
| AR-002 | Open (Medium, cat. 11) | Resolved | SR-006 DS-001, walk rows, tests | `installingParts` is stopped by `stopAll` (staged parts are loaded outside `this.loaded`, `:451-460`). The start sweep removes folders with no `state.json` entry and no `package/`; the entry is written only after the swap (`:411-414`). The package clears its own unfinished run, verifies every pin before touching the VM, writes the stamp last, and reports "Not set up" after a failed Update. The existing parts' `stop` tolerates the new calls. |
| AR-003 | Open (Medium, cat. 6) | Resolved | SR-006 Dependency Rules | Planned edges with T/V and spine steps, removed edges, forbidden shortcuts; no listed edge closes a cycle. |
| AR-004 | Open (Medium, cat. 5) | Resolved | SR-006 Overlap Check, file mapping | `updateOf` maps the rule's reasons; the newer-version comparison stays in `updateOf`. |
| AR-005 | Open (Low, cat. 11) | Resolved | SR-006 walk row | The row states the 752 race correctly. |
| AR-006 | Open (Low, cat. 7) | Resolved | SR-006 C-3 | "Being updated or removed" comes from `start`'s `EXTENSION_BUSY`. |
| AR-007 | Open (Low, cat. 9) | Resolved | SR-006 C-4, file mapping | `migrations/remove-docker-desktop-computers/`, ID in the class, prerequisite `20261207_sandboxes_to_computers`. |
| AR-008 | Open (Low, cat. 1) | Resolved | investigation notes, requirements | The rows say rootful in the VM; P-1's measured rootless facts stay as history. |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 9.3 → 10, with all eight findings resolved.
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty:
  - R-F (U-5): one API/E2E check of a folder on an external volume under `/Volumes`;
  - the 752 starting-removal race, unchanged;
  - an install step that runs after `stopAll` is cleaned up at the next start;
  - implementation notes 1–3 in the report.

### ARCH-REV-003 — Round 3: SR-007, `ctx.shortDir` for the engine

- Canonical design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md` (section "SR-007 Delta Review")
- Review round and trigger: round 3; SR-007 @ `2f756f87de`, from implementation's Design Impact on CRR-001 F-1 (Lima's 104-byte socket path limit)
- Triggering role, report path, and finding IDs: Implementation Engineer through the Solution Designer; `code-review-report.md` CRR-001 F-1 (and F-2 for the C-1 text)
- Relevant solution revision IDs: SR-007
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed in the review result: only the delta was reviewed. One new optional field in the unreleased contract v3, three existing owners extended, no new module edge; the budget arithmetic was verified (69 + n bytes, n ≤ 34); nothing in core lists the app data root. Two implementation notes were added (4: delete `shortDir` before `<id>/`; 5: test nodes need an app data real path of at most 65 bytes).

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 10 → 10
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: custom app data folders longer than 65 bytes (or account names over 34 characters) are refused with a named reason; R-F (U-5) unchanged.

### ARCH-REV-004 — Round 4: SR-008, the provider's stop order

- Canonical design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md` (section "SR-008 Delta Review")
- Review round and trigger: round 4; SR-008 @ `bb5ca6f3c7`, from code review CRR-003 FO-1 (Design Impact) and FO-2 (Unclear) after API/E2E round 1
- Triggering role, report path, and finding IDs: Code Reviewer through the Solution Designer; `autobyteus-770-api-e2e` worktree `code-review-report.md` (CRR-003 FO-1, FO-2) and `api-e2e-execution-coverage-report.md` (CEL-10, CEL-11)
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: Pass (ARCH-REV-003)
- Current authoritative decision: Fail
- What changed in the review result: SR-008's direction holds (notice before the stop, `release()` at once, cancelling `stop`, Remove/Update stop on a failed stop). Tracing the awaited listener against the code found that its removals go through the queued `whenRunning`, behind the start that only the part's later stop cancels.

#### Prior Finding Resolution

None open before this round.

- New or remaining finding IDs:
  - AR-009 (Medium, Design Impact): `engineStopping` → `removeClaimed` → `engine.whenRunning` is enqueued behind the `ensureRunning` in flight (`computer-engine.ts:45-49`, `computer-manager.ts:451`). During a VM boot that start ends only when the part's `stop` cancels it, and the part stops only after the awaited listener. So every Off/Update/Remove during a boot waits out the 5 s bound and logs an overrun; the walk rows (Off during boot, CEL-10) assert an order that does not run. Fix: `engineStopping`'s removals skip the container without the engine queue (or `release()` makes later `whenRunning` calls resolve at once); state "nothing an `onStopping` listener awaits waits on the engine queue".
  - AR-010 (Low, Design Impact): the lifecycle `stop` still queues behind a `stop` action (graceful up to 60 s + 10 s), which step 5 now turns into a spurious `EXTENSION_STOP_FAILED`. Fix: the lifecycle stop never waits behind any action in flight.
  - AR-011 (Low): stale `engineStopped` (Interfaces) and `onStopped` (Tests row).
- Material classification changes: none (Material-Premise Gate Pass)
- Score change and the resolved or new findings behind it: 10 → 9.7 average (Data-Flow Spines 9.0, Interface Boundaries 9.4, Design Walk 9.2)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: implementation notes 6–8 (epoch captured at enqueue; C-2's cancel covers `waitForDocker`; keep the part loaded and not restarted after a failed stop); R-F (U-5) unchanged.

### ARCH-REV-005 — Round 5: SR-009, answers ARCH-REV-004

- Canonical design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md` (section "SR-009 Resolution Review")
- Review round and trigger: round 5; SR-009 @ `56942e4dd5`, the Solution Designer's answer to ARCH-REV-004
- Triggering role, report path, and finding IDs: Architecture Reviewer (ARCH-REV-004: AR-009, AR-010, AR-011)
- Relevant solution revision IDs: SR-009, SR-008
- Prior authoritative decision: Fail (ARCH-REV-004)
- Current authoritative decision: Pass
- What changed in the review result: `whenRunning` resolves at once outside the queue when not running and no current-epoch start is queued, and the rule "nothing an `onStopping` listener awaits waits on the engine queue" is stated and walked (Off during the boot with a later create; Remove during the boot). The lifecycle stop never waits behind any action. Names are fixed.

#### Prior Finding Resolution

| Finding | Status | Evidence |
| --- | --- | --- |
| AR-009 | Resolved | DS-004 step 3, interface comment on `whenRunning`, re-walked rows; the normal unreleased case still waits for a start in flight |
| AR-010 | Resolved | C-2 sentence; walk row "Remove or Update clicked while a `stop` action runs" |
| AR-011 | Resolved | Interfaces `engineStopping(): Promise<void>`; Tests row `onStopping` cases |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 9.7 → 10
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: implementation note 9 (the start in flight counts as queued for `whenRunning`'s at-once rule), note 10 (editorial clause in DS-004 step 3); notes 6–8 carried; R-F (U-5) unchanged.
