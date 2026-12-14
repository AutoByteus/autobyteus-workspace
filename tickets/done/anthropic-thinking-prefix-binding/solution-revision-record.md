# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-102) | N/A | N/A | Approved | UC-001..UC-009, REQ-001..REQ-008, AC-001..AC-009 | Approved by the Solution Designer within the direction, user informed |
| SR-002 | Mixed | Architecture investigation (AF-002) and the design | AF-002 | SR-001 Approved | Approved; design Ready | REQ-002 | REQ-002 narrowed; design-spec.md written |
| SR-003 | Design | ARCH-REV-001 (Fail, Design Impact) | AR-001, AR-002, AR-003, AR-004 | Design Ready (SR-002) | Design Ready; requirements unchanged (SR-002) | None changed (protects REQ-001, REQ-002, REQ-005, AC-006) | Design revised |
| SR-004 | Requirements | User request, 2026-12-14 ("There should be a beta release for this ticket write in the requirement please") | N/A | Requirements SR-002 Approved; design SR-003 Ready (ARCH-REV-002 Pass); implementation and code review passed | Requirements Approved by the user | REQ-009, AC-010, DEC-006 (new); scope | Beta release added to the ticket |

## Revision Entries

### SR-001 — Requirements baseline: pin media and recover from the reasoning refusal

- Phase and classification: Requirements, `Initial Baseline`.
- Trigger: Task autobyteus-102 from `/project_task_manager`; the founder's run's 400 "Invalid `signature` in `thinking` block … bound to a different conversation".
- Triggering finding IDs: N/A.
- Prior status: N/A. Current status: requirements `Approved`; design not yet created.
- IDs affected: UC-001..UC-009, REQ-001..REQ-008, AC-001..AC-009, QR-001..QR-003, DEC-001..DEC-005.
- Scenario basis: the founder's run (structure only) and probe run3 (Reproduced); rejected: remote URL media changing later (Unclear), the model wanting the current content of an old path (Unsupported).
- Why recorded: the first coherent baseline.
- Canonical sections: `requirements-doc.md` (all), `investigation-notes.md` (all but Architecture Investigation Findings).
- Supplements: `probes/turn-replay-probe.ts`, `probes/shape.py`, `probes/apimap.py`, `evidence/probe-run2-no-overwrite-green.json`, `evidence/probe-run3-overwrite-red.json` (evidence only).
- Product design: N/A.
- Intended behavior changed: N/A (baseline).
- Approval: SR-001 approved by the Solution Designer within the direction (the Task: "Decide the design yourselves"); user informed in my conversation, 2026-12-14.
- Supplement approvals: none needed (evidence only).
- Design/review basis invalidated: N/A.
- Classification changes: N/A.
- Handoff: none (the cause and a workaround were reported to the manager; no route handoff).
- Downstream impact: N/A.
- Remaining gaps: U-001 (resolved in SR-002's investigation).
- Next action: architecture design.

### SR-002 — REQ-002 narrowed; architecture design Ready

- Phase and classification: Mixed (evidence + design), `Refinement`.
- Trigger: architecture investigation AF-002: the media sanitizer drops media the model does not accept per request, on a copy; the history itself is model-neutral.
- Triggering finding IDs: AF-002.
- Prior status: requirements SR-001 Approved. Current status: requirements SR-002 Approved; `design-spec.md` Ready.
- IDs affected: REQ-002 only. Before: "Media that today is not sent inline (over 25 MB, unreadable, or unsupported by the model) keeps today's handling and is not copied." After: over 25 MB or unreadable is not copied; media the current model does not accept is still pinned and, as today, left out of each request for that model. AC-005 is unchanged (it tests over 25 MB and unreadable).
- Scenario validity: unchanged.
- Why recorded: pinning cannot know the model (the memory layer is model-neutral, and the model of a run can change); the stated "not copied" for unsupported media would have needed the memory layer to know model capabilities.
- Canonical sections changed: `requirements-doc.md` (Document Status, REQ-002, Readiness); `investigation-notes.md` (U-001 resolved: only the founder's run has the failure, 2 `turn_failure` rows; Architecture Investigation Findings AF-001..AF-008); `design-spec.md` created.
- Supplements: none changed.
- Intended behavior changed: `Yes`, narrowly (unsupported media is kept in the history; requests are unchanged).
- Approval: approved by the Solution Designer within the direction; user informed in the result to the manager.
- Design/review basis invalidated: none (first design).
- Post-design classification: Task size `Medium`; architectural risk `High` (new persisted media folder with deletion of unreferenced files; a new resend outcome in the turn loop). See design-spec, Task Size And Architectural Risk.
- Handoff: per `get_handoff_rules` at this round's end.
- Downstream impact: architecture review of `design-spec.md`.
- Remaining gaps: none.
- Next action: route by the handoff rules.

### SR-003 — Design revision for ARCH-REV-001

- Phase and classification: Design, `Design Impact`.
- Trigger: architecture review ARCH-REV-001 (`design-review-report.md`), Fail, score 9.4.
- Triggering finding IDs: AR-001 (compaction writes the snapshot without pruning), AR-002 (local media test with two owners), AR-003 (absolute references vs. run-folder moves; migration checklist), AR-004 (GLOSSARY and run-storage contract missing from the inventory).
- Prior status: design Ready at SR-002 (commit d7c15d4506). Current: design Ready at SR-003; requirements SR-002 unchanged.
- IDs affected: none changed; the fixes protect REQ-001, REQ-002, REQ-005, QR-001, AC-006.
- Scenario validity: unchanged.
- Why recorded: all four findings hold against the code (checked: `accepted-compaction-committer.ts:29`, `memory-manager-compaction-coordinator.ts:393-396`, `media-payload-formatter.ts:48-58` and its callers, the migration guideline § 2, `collaboration_model.md` § 3, `GLOSSARY.md` Memory).
- Changes:
  - AR-001: removal of unused pinned media moves into `WorkingContextSnapshotStore.write(agentId, payload, mediaInUse)`, a required argument; both live writers (controller `persist`, compaction commit) pass `mediaSourcesOf(messages)`. The dead `RunMemoryFileStore` snapshot writer is removed (the reviewer's FU-001 taken into scope). DS-003, UC-005, the walk and tests updated.
  - AR-002: `isValidMediaPath` becomes synchronous and is the one local-media test for the readers and the store; the store adds only size, readable and already-pinned. Callers (4 renderers, sanitizer, formatter) drop `await`.
  - AR-003: references stay absolute; removal matches by name under `working_context_media/`, so a moved folder never loses bytes; the run-storage contract tells migrations that move run folders to rewrite the strings. The Data Migration Guideline checklist is answered in the design spec.
  - AR-004: `GLOSSARY.md` (Memory; new "Pinned media") and `collaboration_model.md` § 3 added to the inventory.
  - Investigation notes: AF-004 wording corrected (pre-render protocol repair after capture keeps all media); AF-009..AF-011 added.
- Canonical sections changed: `design-spec.md` (Basis, Size, Evidence, Change Scope, UC rows, Health, Data Contract and checklist, DS-003, Ownership, Overlap, Boundaries, Dependencies, Interfaces, Mapping, Removal, Examples, Sequence, Tradeoffs, Risks, Walk, Guidance); `investigation-notes.md`; `follow-ups.md` (FU-001 taken into scope).
- Intended behavior changed: `No`.
- Approval impact: none (technical design revision; requirements approval at SR-002 stands).
- Design/review basis invalidated: ARCH-REV-001's reviewed basis (d7c15d4506) is superseded for the changed sections.
- Post-design classification: Medium / High, unchanged (more files, each change small).
- Handoff: per `get_handoff_rules`: back to `/architecture_reviewer`.
- Downstream impact: the Anthropic renderer gets a one-line change (`await` removed); autobyteus-92 also changes that renderer: a trivial merge, noted for the manager.
- Remaining gaps: none.
- Next action: architecture re-review.

### SR-004 — A beta release in this ticket

- Phase and classification: Requirements, `Requirement Gap` decided by the user (delivery scope; no product behavior changes).
- Trigger: the user in my conversation, 2026-12-14: "There should be a beta release for this ticket write in the requirement please".
- Triggering finding IDs: N/A.
- Prior status: requirements SR-002 Approved; design SR-003 Ready (ARCH-REV-002 Pass); implementation (4f386fb71d, IR-001) and code review (CRR-001 Pass) done. Current: requirements SR-004 Approved.
- IDs affected: new REQ-009 (a beta per `RELEASE.md` after the merge), AC-010 (the tag and its pipelines), DEC-006 (beta, decided by the user); Scope Guardrail In Scope. The Task's "No release in this Task" is replaced by the user's decision.
- Scenario validity: unchanged.
- Why recorded: the user asked for it.
- Canonical sections changed: `requirements-doc.md` (Document Status, In Scope, REQ-009, AC-010, DEC-006, Traceability, Readiness).
- Intended behavior changed: `No` (product behavior); delivery scope `Yes`.
- Approval: the user, 2026-12-14 (my conversation).
- Design/review basis invalidated: none (the design, its reviews, the implementation and the code review do not depend on the release).
- Classification changes: none.
- Downstream impact: the delivery engineer cuts the beta after the merge (`RELEASE.md`); the manager is told the Task now includes a beta.
- Next action: the ticket continues on its route; delivery carries out REQ-009.

### Evidence decision DEC-007 (no revision of requirements or design)

- 2026-12-14, on API/E2E round 1's request: AC-009's live non-Anthropic image request is proved by the built-server emulation (custom OpenAI-compatible provider on a test-owned 127.0.0.1 endpoint); a real non-Anthropic provider's acceptance is an `Accepted Unverified Risk` (`requirements-doc.md` DEC-007). Decided by the Solution Designer; user informed. Requirements and design unchanged.
