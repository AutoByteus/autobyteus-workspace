# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-004 | Round D split; D1 designed (2026-12-01) | SR-003 | Round D1 (REQ-D1, AC-D1) approved within the direction; design D1-1…D1-3 with an additive web/server contract; Small–Medium / Low, direct, after Round C. D2 (677 FU-002) needs a stored field and a cross-node field: contract and prototype first | `requirements-doc.md`, `design-spec.md` |
| SR-003 | Round C designed (2026-12-01) | SR-002 | Round C (REQ-C1…C3; AC-C1…C3; DEC-C1) approved within the direction; design C-1…C-3; Small–Medium / Low, direct, after Round B | `requirements-doc.md`, `design-spec.md` |
| SR-002 | Round B designed while Round A is implemented (2026-12-01) | SR-001 | Round B (REQ-B1, B2; AC-B1…B3) approved within the direction; design B-1, B-2; Medium / Low, direct, after Round A | `requirements-doc.md`, `design-spec.md` |
| SR-001 | Task autobyteus-685 from `/project_task_manager` (the founder: "Dispatch 685"), 2026-12-01 | N/A | All items verified present on `b835c56f5c`; four rounds planned. Round A (test code) approved and designed: Small / Low, direct | `investigation-notes.md`, `requirements-doc.md`, `design-spec.md` |

## Revision Entries

### SR-001 — Items verified; Round A designed

- **Verification:** every item was checked against the current code. None is fixed, so none is dropped. FU-009 is watch only. R, F and G are the founder's.
- **Rounds:**
  - A: test code;
  - B: test code and test infrastructure;
  - C: small web items;
  - D: web items with rows and notices.
- **Round A:** REQ-A1…A4 and AC-A1…A5, approved within the direction. Design A-1…A-4. Small / Low, direct to `/implementation_engineer`.

### SR-002 — Round B designed

- **677 FU-003:** trace the three untraced causes first, then judge each expectation against the Collaboration Model. A contradicting product answer is reported as a product defect, not hidden.
- **654 FU-006:** TESTING.md's Claude isolation (throwaway `HOME` and `CLAUDE_CONFIG_DIR`, api-key mode, the test vault) and a fixed builder. A duplicate suite may be retired, with its reason recorded.
- **Classification:** Medium / Low, direct.

### SR-003 — Round C designed

- **654 FU-007:** an open that finds its Team mounted by another caller continues on the mounted Team (a typed outcome, one continuation, the existing mounted path), instead of failing.
- **654 FU-005:** the add-node form wraps by card width (a container query, as in `NodeRow.vue`).
- **654 FU-002:** DEC-C1 says any successful read clears the Refresh error, as today. The probe holds its failing route through the persistence window and records the background reads that cleared it under load.
- **Classification:** Small–Medium / Low, direct.

### SR-004 — Round D split; D1 designed

- **D1 (677 FU-001):** the earlier pages get a `notice` visual from the already-stored notice traces. The web browse view renders it with the latest feed's notice component and label rule. The contract addition is additive.
- **D2 (677 FU-002):** recognizing "this node's owner" in a run another node holds needs the posting node's pinned **node ID** (`PeerNode.nodeId`, pinned at pairing). Today the stored mark holds only a name, which is this node's label for the peer and can be renamed or reused.
  - The likely contract: the stored `user` trace gains the posting node's ID next to its name; the run's node tells a requesting peer which messages that peer's own owner posted.
  - This adds a stored field and a cross-node field. Design it data contract first, with a two-node prototype (DESIGN.md rule 13), then send it to architecture review.
  - A mark without an ID (older messages) shows "Owner of node <name>", never "You", so no migration is needed.
