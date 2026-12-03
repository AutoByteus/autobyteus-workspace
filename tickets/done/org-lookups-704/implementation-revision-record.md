# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 (direct) | N/A | `Initial Baseline` | SR-001 | L-2 not reproduced (no change, two probe cases); L-3 built in the Org tree; L-1 right, Orgs under a Project a product question (FU-001); FU-004's two doc spots |

## Revision Entries

### IR-001 — the Org lookups reproduced; Task summaries in the Org tree; docs

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (SR-001), direct route.
- Triggering finding IDs: N/A (696's FU-001, FU-004).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result:
  - L-2 isn't reproduced on desktop (SDV-08) or phone (MSP-704-1); no store change;
  - L-3: `AgentOrgRunMemberTree.vue` gives its delegated rows their Task (`useTaskWorkerTasks`), red spec first;
  - L-1: the Projects view is right after an Org stop and deletion; an Org can't be started under a Project, which is recorded as FU-001;
  - FU-004: the `topRun` comment and `projects.md`'s root fields.
- Related solution revision IDs: SR-001.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial implementation.
- Approved behavior or requirement IDs affected: REQ-001…REQ-004, AC-001…AC-004.
- Implementation delta: one component (+7 lines), its spec, two probe cases (a new case module), a comment and a doc paragraph.
- Changed files or areas: `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: `implementation-handoff.md`, Checks Run (IMP-01…IMP-06).
- Next recipient or routing: `/api_e2e_engineer` (Medium / Low, direct).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.
