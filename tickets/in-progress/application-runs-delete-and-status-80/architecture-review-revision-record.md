# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `handoff-sr-003.md` | SR-003 (SR-002 paused, no result) | N/A | Fail | 9.2; categories 2 and 4 at 7 | AR-001, AR-002, AR-003, AR-004, AR-005 |
| ARCH-REV-002 | Round 2, `handoff-sr-004.md` | SR-004 | Fail | Pass | 9.6; categories 1, 4, 6 and 10 at 9 (Low only) | AR-001…AR-005 resolved; AR-006, AR-007, AR-008, AR-009 new (Low) |

## Revision Entries

### ARCH-REV-001 — First review of SR-003 (one run machinery, deletion, status)

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 1; Solution Designer's Architecture Design Complete for SR-003 (Large / High).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-sr-003.md`; N/A.
- Relevant solution revision IDs: SR-003. SR-002's review was paused at the Solution Designer's request on 2026-12-09 before a result, so no SR-002 review result exists.
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What was established: the merge's core holds. One manager decides a run's profile from its own record, the Application profile keeps integrations out structurally, the scope owns the profile's lifecycle, and the two policy instances are a deviation whose reason holds. Open:
  - SR-002's deletion design exists only in git history (AR-001);
  - a cross-run delivery path reaches app team members after the merge, before the planned router rule (AR-002);
  - the claim that nothing restores app runs at startup is false (AR-003);
  - two Low statement and inventory gaps (AR-004, AR-005).

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (Low), AR-005 (Low).
- Material classification changes: None.
- Score change: baseline 9.2. Category 1 = 8, category 2 = 7, category 4 = 7, all others 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: team-run removal not prototyped; FU-002 (dead `getAgentRunResumeConfigService`) recorded.

### ARCH-REV-002 — Second review: SR-004 answers ARCH-REV-001

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer's Architecture Design Complete for SR-004 (`handoff-sr-004.md`, commit `f4e4110574`; Large / High).
- Triggering role, report path, and finding IDs: Solution Designer; answers ARCH-REV-001's AR-001…AR-005.
- Relevant solution revision IDs: SR-004 (supersedes SR-003).
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass.
- What changed in the review result:
  - All five prior findings are resolved, verified in the current artifacts and at the cited code.
  - SR-004's changes beyond the findings hold against the code:
    - `isLive` dropped in favor of the catalogs' liveness checks;
    - one admission owner;
    - `executionProfileKind` stamped once;
    - the supervisor builds every run service;
    - the spine splits;
    - the publication deviation recorded;
    - the completed removal list.
  - Four Low statement findings are new.
  - Follow-up FU-003 (urgent) records a pre-existing reverse path: an app's agent can message a user's running agent. The change does not alter it.
  - The report follows the team's renumbered principles and the reordered template (2026-12-09). Use Case Coverage now scores in category 1.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004; `design-spec.md` Data Contract, DS-003/DS-004 chains, Interface Boundary Mapping, deletion file tables, examples | The spec now carries the deletion design: `deleteApplicationRun` 6, `deleteBindingLookups` 3, `unwatchSearchRun` 3, `RUN_OWNED_BY_APPLICATION` 4, `BEGIN IMMEDIATE` 3 (all 0 in SR-003); order, per-step idempotence, validation table present |
| AR-002 | Open (High) | Resolved | SR-004; `use-case-spines.md` U12/DS-019, §4.4 Pass 2; investigation fourth pass | `rootOf` is built on `statusesOf` (`running-agents.ts:27-40`), so the filter covers cross-run `deliverUnrelated` (`cross-run-message-delivery.ts:248`) and the peer receiver (`remote-message-receiver.ts:104`); the router asks before the direct post (`global-agent-run-message-router.ts:157-175`); members go through the agent manager (`configured-agent-activation-planner.ts:137`), so the stamp is readable; indirect readers classified and checked; before/after tests planned |
| AR-003 | Open (Medium) | Resolved | SR-004; U5/DS-012; Dependency Rules; AC-014, SCN-010 | Scope built in the platform build (`build-application-platform-runtime.ts:139-141`) before listen; `recoverAfterListen` after listen in both hosts (`server-runtime.ts:238-249`, `start-standalone-application-host.ts:290-332`); invariant stated, restart test per host |
| AR-004 | Open (Low) | Resolved | SR-004; Data Contract "Ownership"; AC-006 | Stated: another app's ID is unknown in the caller's database; resolves, nothing changed |
| AR-005 | Open (Low) | Resolved | SR-004; investigation inventory | Rows for SD-02 and `use-case-spines.md` present (`investigation-notes.md:154-155`) |

- New or remaining finding IDs: AR-006 (Low, category 4), AR-007 (Low, category 10), AR-008 (Low, category 6), AR-009 (Low, category 1).
- Material classification changes: None.
- Score change: 9.2 → 9.6.
  - Category 1: 8 → 9 (AR-003, AR-004 and AR-005 resolved; AR-009 is new and Low).
  - Category 2: 7 → 10 (AR-001 resolved).
  - Category 4: 7 → 9 (AR-002 resolved; AR-006 is new and Low).
  - Category 6: 10 → 9 (AR-008).
  - Category 10: 10 → 9 (AR-007).
  - The others are unchanged at 10.
- Recommended recipient: Implementation Engineer, with the Low findings named; the Solution Designer receives an informational notice.
- Remaining risks or uncertainty:
  - The merge has been read, not built.
  - Team-run removal is not prototyped.
  - FU-003 (urgent, outside this ticket).
