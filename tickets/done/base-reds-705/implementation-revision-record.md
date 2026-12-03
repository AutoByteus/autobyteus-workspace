# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 (direct); SR-002 and its addenda | N/A | `Initial Baseline` | SR-001, SR-002 | SIR-002 a product defect, fixed; DLP-006 and G5-001 probe defects, fixed; 32/32 in the whole probe |

## Revision Entries

### IR-001 — three whole-probe reds traced to their commits and fixed

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (SR-001), direct route; SR-002 (the append change) and its addenda (AC-004, the follow-up).
- Triggering finding IDs: N/A (697's FU-001…003).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result:
  - SIR-002: a product defect in `environment-assignment-lines.ts` (since `33f632054c`, exposed by 623's `1b7be45124`). The append and the removal are now exact inverses; the spec was red first;
  - DLP-006: a probe defect since 461's own-run layout. Stripped members carry the Team's launch;
  - G5-001: a probe defect since the case was added (`c0770ea7b0`). `openTeamRun` expands every definition row of the Team;
  - follow-up FU-001: `mcps.json`, and the sealed `peers-to-node-keys` migration for the record.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial implementation.
- Approved behavior or requirement IDs affected: REQ-001, REQ-002, AC-001…AC-004.
- Implementation delta: one product helper (27 lines changed), its new spec, and two probe helpers.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: `implementation-handoff.md`, Checks Run (IMP-01…IMP-06).
- Next recipient or routing: `/api_e2e_engineer` (Medium / Low, direct).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.
