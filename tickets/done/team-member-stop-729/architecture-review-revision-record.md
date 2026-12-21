# Architecture Review Revision Record — autobyteus-729

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / SR-004 design complete (Large / High) | SR-003, SR-004 | N/A | Fail (Design Impact) | 9.3; Design Walk 7 | AR-001…AR-007 |
| ARCH-REV-002 | Round 2 / SR-005 revised (e852383e95, def5a256e4) | SR-004, SR-005 | Fail | Fail (Design Impact) | 9.8; Data Contract 8 | AR-007 (open); AR-001…AR-006 resolved |
| ARCH-REV-003 | Round 3 / SR-006 (610acdcfaf), paused for the founder's UI review, resumed with SR-007 (37b3e9b90d) | SR-005, SR-006, SR-007 | Fail | Pass | 9.95; Owner-To-File Mapping 9.5 | AR-007 resolved; AR-008 (Low) new |

## Revision Entries

### ARCH-REV-001 — The live Save needs one serialization point per member; three rules undecided

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/design-review-report.md`
- Review round and trigger: round 1; the Solution Designer's handoff `handoff-architecture-review-sr004.md` (commit 73b11a53c5).
- Triggering role, report path, and finding IDs: Solution Designer; N/A; N/A.
- Relevant solution revision IDs: SR-003, SR-004.
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail (Design Impact).
- What changed or what baseline was established:
  - Baseline review.
  - Module graphs were built for server and web at 73b11a53c5 (TypeScript parser, type-only imports included). Every planned edge is one-way or inside an existing reciprocal folder pair; no new pair is added.
  - The base has not drifted in the area (`origin/personal` 31e4170768).

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (High): the gate does not serialize; a delivery can restore a changed member on its old spec between the stop check and `replaceSelection`.
  - AR-002 (Medium): `TeamMemberSwitchControl` cannot user-stop or fence.
  - AR-003 (Medium): `scopeDirty` versus the Team preview.
  - AR-004 (Medium): one delegator Save over several Team copies.
  - AR-005 (Medium): dead `checkStoppedSelections`.
  - AR-006 (Low): paths and docs.
  - AR-007 (Low): the application-owned editability input.
- Material classification changes: None (`Large` / `High` confirmed).
- Score change: baseline: 9.3 overall. Category 2 is 9.5, 7 is 8, 9 is 9.5, 10 is 8, 11 is 7.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - The same window exists in the member runtime switch (follow-up recommended).
  - V-1 stays open.
  - The node's "not quiet" is wider than the web's "working".

### ARCH-REV-002 — Fences verified; one wrong application input remains

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/design-review-report.md`
- Review round and trigger: round 2. The trigger is the Solution Designer's handoff `handoff-architecture-review-sr005.md` (e852383e95), then the DC-08 reuse message (def5a256e4).
- Triggering role, report path, and finding IDs: Solution Designer; this report; AR-001…AR-007.
- Relevant solution revision IDs: SR-004, SR-005.
- Prior authoritative decision: Fail (ARCH-REV-001, 9.3).
- Current authoritative decision: Fail (Design Impact).
- What changed:
  - Re-checked every claimed update against the design spec, the requirements, the investigation notes and the code.
  - The module graphs were reused; the base is unchanged in the area.
  - The DC-08 reuse was verified on `origin/personal`: 04ad2a2354, merge 13a824c19e.

#### Prior Finding Resolution

| Finding | Severity | Status | Evidence |
| --- | --- | --- | --- |
| AR-001 | High | Resolved | Fences are taken in address order before the root lock. Inside them: the stops, the `isStopped()` re-check, the commit and `replaceSelection`; they are released in reverse. A-39 is corrected. Verified against `configured-agent-execution-support.ts:9-31` and `configured-agent-execution-handle.ts:265-273`. A-50 holds: no lock → fence path (`root-communication-engine.ts:357, :379`). |
| AR-002 | Medium | Resolved | `TeamMemberControl` is in `team-run-backend.ts`, returned by backend, manager, `FlatTeamRunBackend` and `TeamRun`. The Save calls the user stop on the control itself. |
| AR-003 | Medium | Resolved | `directlyEdited` replaces `scopeDirty`. Save-off is owned by `canSave` / `changesAllowed`. A started, directly edited member goes under "Working now". |
| AR-004 | Medium | Resolved | DS-005 step 7: the sequence is driven by `ExistingRunConfigEditor.save`, with "(k of n)" in the title. Cancel stops the rest; a refusal reopens only that Team. REQ-011 extended, AC-026 added, Product e068727a. |
| AR-005 | Medium | Resolved | `checkStoppedSelections` is in the removal plan (A-52). |
| AR-006 | Low | Resolved | Editor path, docs, the one client file and the third caller (A-55). |
| AR-007 | Low → Medium | Still open (rescoped) | The input is now named, but as `ownerOfRun`, which ignores liveness. A stopped application Team would be locked while its Save is accepted. The existing live-only owner (`StudioRunModelConfigService.getTeamRunResumeConfig`, `hasLiveRunOwnership`) already locks a live one. |

- New or remaining finding IDs: AR-007 (Medium, category 2).
- Material classification changes: None (`Large` / `High`).
- Score change: 9.3 → 9.8. Categories 7, 9, 10 and 11 go to 10. Category 2 goes from 9.5 to 8 (AR-007 is now a behavior change, not only a writing gap).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: FU-729-08; V-1; a delivery waits during a named member's user stop; the REQ-015 spec name; the `docs/settings.md` merge with autobyteus-863.

### ARCH-REV-003 — AR-007 resolved; SR-007 view delta sound; Pass with one Low

The review was paused before handoff at the founder's request (2026-12-16) for the Solution Designer's Product UI review. It resumed with SR-007 (37b3e9b90d, handoff `handoff-architecture-review-sr007.md`).

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/design-review-report.md`
- Review round and trigger: round 3. The trigger is the Solution Designer's handoff `handoff-architecture-review-sr006.md` (610acdcfaf).
- Triggering role, report path, and finding IDs: Solution Designer; this report; AR-007.
- Relevant solution revision IDs: SR-005, SR-006, SR-007.
- Prior authoritative decision: Fail (ARCH-REV-002, 9.8).
- Current authoritative decision: Pass.
- What changed:
  - `git diff def5a256e4 610acdcfaf` touches only ticket documents. In the design: the contract row (:188), the file row (:587), Change Sequence step 4 (a new unit), the Design Walk row and Guidance For Implementation.
  - A-54 is corrected. The REQ-015 spec name is fixed.
  - Each change was re-checked against `studio-run-model-config-service.ts:56-67, 141-155`, `application-run-owners.ts:23-36`, `team-run-history-service.ts:124-128` and `build-studio-server.ts:330`.
  - SR-007: `git diff 610acdcfaf 37b3e9b90d` changes view rows, citations and records only (DC-10…DC-13, Product a2ce51a1). Each DC maps to an existing owner: `settingSummary`, the members' statuses, the Team draft's following rule, `teamScopeEditable.lock`.

#### Prior Finding Resolution

| Finding | Severity | Status | Evidence |
| --- | --- | --- | --- |
| AR-007 | Medium | Resolved | The history service takes `teamRunModelConfigEditability({ available, archived })` and has no application input. The live-application lock stays in the existing wrapper (`hasLiveRunOwnership`), the same check as the Save's refusal. A stopped application Team stays editable. The unit covers ordinary live, stopped application and live application Teams. |

- New or remaining finding IDs: AR-008 (Low, category 9): Change Sequence step 8 omits DC-10…DC-13 and VIS-021…023; the stale "A-01…A-47" header.
- Material classification changes: None (`Large` / `High`).
- Score change: 9.8 → 9.95. Category 2 goes from 8 to 10; category 9 goes from 10 to 9.5 (AR-008).
- Recommended recipient: Implementation Engineer.
- Remaining risks or uncertainty: FU-729-08; V-1; the "not quiet" versus "working" difference; a delivery waits during a named member's user stop; the integration with 863's `docs/settings.md`.
