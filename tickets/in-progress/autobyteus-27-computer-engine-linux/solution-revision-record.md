# Solution Revision Record — autobyteus-27 Computer Engine on Linux hosts

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline after Phase 1 read-only probes (P-2 items 1–3, 7, 8) | N/A | N/A | Ready for Approval | UC-001…UC-006, REQ-001…REQ-007, AC-001…AC-009, DEC-001…DEC-007 | Recommendation sent to the PTM; waits for DEC-001, DEC-004, DEC-006, DEC-007 |
| SR-003 | Mixed | Lima system-path finding; founder FR-1/FR-2 moved to the Mac | P-2b run 1 | Approved (linux-x64) | Approved (engine); folders waiting for the Mac | DEC-004, DEC-008, REQ-005, AC-007 | handoff to the Mac via the PTM |
| SR-002 | Mixed | Founder go-ahead; Mac PTM review | Mac PTM 1–5 | Ready for Approval | Approved (linux-x64) | DEC-001, DEC-004, DEC-006, DEC-007, DEC-008, REQ-005 | P-2b next |

## Revision Entries

### SR-001 — Linux slice baseline and Phase 1 recommendation

- Phase and classification: Requirements, Initial Baseline
- Triggering evidence: Task autobyteus-27 (2026-12-12), 770 `linux-slice-handoff.md`, P-2 read-only probes (`evidence/P-2/readonly-probes.md`)
- Triggering finding IDs: N/A
- Prior status: N/A (the parent 770 REQ-011 / UC-011 / AC-010, approved by the founder 2026-12-11, moved here by DEC-013)
- Current status: requirements `Ready for Approval`; design not started
- IDs affected: UC-001…UC-006, REQ-001…REQ-007, AC-001…AC-009, QR-001…QR-003, DEC-001…DEC-007
- Scenario-basis changes: emulation fallback, containers on the host's Docker, a Linux node in a container rejected; linux-arm64 proof `Unclear` (DEC-006)
- Why recorded: the Task asks for a recommendation before building
- Canonical sections: all new
- Supplements: `evidence/P-2/readonly-probes.md`; `phase1-recommendation.md` (the handoff to the PTM)
- Product design: N/A
- Intended behavior changed: No (realizes 770 REQ-011 on Linux); DEC-006 option B would narrow it (founder)
- Approval impact: not approved; needs the founder's answers (Needs user: DEC-001, DEC-004, DEC-006, DEC-007)
- Design / review basis: N/A
- Classification: N/A before design
- Handoff: `phase1-recommendation.md` → `/project_task_manager` (the Task's requested route: recommendation to the PTM before building)
- Remaining gaps: U-L1…U-L5; P-2b after DEC-007
- Next action: on the founder's answers, record approval, run P-2b, write the design spec (narrow revision of 770's design for Linux), classify and route

### SR-002 — Founder's go-ahead; Mac PTM's review points

- Phase: Requirements (approval) + evidence. Classification: Refinement.
- Trigger: Mac PTM's points 1–5 via the PTM (2026-12-12); the founder in the Solution Designer's conversation (2026-12-12): "continue to work … make sure that the computer … features completely working on the current system".
- IDs affected: DEC-001, DEC-004, DEC-007 decided; DEC-008 added (a shared folder strictly inside a root, both OS); REQ-005 reworded; DEC-006 still open (option C, a hosted arm64 runner with KVM, found unavailable: actions/runner-images#14062, #14549).
- Intended behavior changed: DEC-008 tightens shared folders on both OS (a root itself refused); no other change.
- Approval: the founder (his words above), for linux-x64; the reading of his words is stated to him.
- Supplements: phase1-recommendation.md §3a (card text per distribution, the container gets no root, 4C), §3b (Phase 2 plan additions).
- Next action: P-2b on this machine (QEMU install by the founder), then the design spec.

### SR-003 — Folder sharing moves to the Mac team

- Phase: Mixed (evidence + requirement change). Classification: Requirement Gap resolved by the founder.
- Trigger: P-2b run 1 (Lima refuses `/home`, `/tmp` as mount points, `validate.go:186`); the founder via the PTM: share any folder (FR-1), create-a-folder-and-share as the main use case (FR-2); then the founder in this conversation: do it on the Mac.
- Affected: DEC-004, DEC-008, REQ-005, AC-007 wait for the Mac team's folder mechanism; the engine build (REQ-001…REQ-004, REQ-006, REQ-007) stays here.
- Supplement: `folder-sharing-handoff-to-mac.md` (findings, a proposed `/host/<dir>` layout and C-2 change, the proposed "New shared folder" flow).
- Next action: the PTM brings it to the Mac PTM; here P-2b reruns with the `/host/<dir>` layout as Linux evidence for the Mac's decision.
