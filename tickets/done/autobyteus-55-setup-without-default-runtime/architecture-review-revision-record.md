# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / design handoff (Large, High) | SR-001, SR-002, SR-003 | N/A | Fail (Design Impact) | 9.7; category 10 Design Actionability 8 | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2 / SR-004 design revision | SR-004 (requirements SR-003) | Fail | Pass | 10; none below 9 | AR-001, AR-002, AR-003 (resolved) |

## Revision Entries

### ARCH-REV-001 — Baseline: server split and contract pass; web adoption rule missing for load, refresh and reset

- Canonical design review report: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/design-review-report.md`
- Review round and trigger: round 1; Solution Designer handoff `Architecture Design Complete` (commit `1876ce99d3`)
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md` in the ticket folder; N/A
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: behavior basis confirmed against the code at the cited lines. The readiness split per issue scope, the `cause` contract and its walks pass; the Claude walk was checked by probe P-1 (signed-out Claude still lists its models, so it reaches the credential branch). The web ownership move passes; the design states the edit-keeping adoption rule only for a slot save, not for load / refresh after sign-in / reset to package defaults, nor for other slots' selection previews (AR-001, Medium). Two Low clarifications: the owner following the route's application id (AR-002) and the save loop reading the one changes derivation (AR-003). FU-006 added to `follow-ups.md` (shared-agent definition errors still quarantine; outside this ticket by REQ-002).

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Low), AR-003 (Low)
- Material classification changes: none; Large / High confirmed
- Score change and the resolved or new findings behind it: baseline 9.7; category 10 at 8 (AR-001), category 6 at 9 (AR-003)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: RSK-001 (accepted), FU-002, FU-006

### ARCH-REV-002 — SR-004 resolves the adoption rule, the application id and the one "unsaved" fact

- Canonical design review report: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/design-review-report.md`
- Review round and trigger: round 2; Solution Designer's SR-004 (commit `7c715970b7`, handoff.md § Round 2)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-004; AR-001, AR-002, AR-003
- Relevant solution revision IDs: SR-004 (design only; requirements unchanged at SR-003)
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Pass`
- What changed in the review result: the round 2 diff was re-read against the code. The three findings are verified resolved in the canonical design spec (§ Adopting A Server Response, Ownership Map, Dependency Rules, Interface rows, Removal Plan, examples and test rows). No new finding; the behavior basis is unchanged (requirements still SR-003).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-004 | design-spec § Adopting A Server Response: one rule for all seven response paths; an edited slot keeps its view, draft, preview and readiness; only the subject slot's preview is cleared; settings keep changed fields' drafts; a failed request adopts nothing; examples "type a setting, sign in, refresh" and "reset one slot"; six test rows |
| AR-002 | Open (Low) | Resolved | SR-004 | Ownership Map / Dependency Rules: `applicationId` ref, immediate watch, clear then load; shell passes `application.value?.id ?? ''` |
| AR-003 | Open (Low) | Resolved | SR-004 | changes util is the one "slot has unsaved edits" fact for the save sequence and the adoption rule; `hasUnsavedDraftChanges` in the Removal Plan; grep: only caller `applicationSetupGate.ts` l.78 |

- New or remaining finding IDs: none
- Material classification changes: none; Large / High
- Score change and the resolved or new findings behind it: 9.7 → 10; category 10 8 → 10 (AR-001, AR-002), category 6 9 → 10 (AR-003)
- Recommended recipient: Implementation Engineer; informational pass to the Solution Designer
- Remaining risks or uncertainty: RSK-001 (accepted), FU-002, FU-006; an edited slot's technical details can lag (accepted in the spec)
