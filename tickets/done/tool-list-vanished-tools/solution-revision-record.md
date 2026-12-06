# Solution Revision Record — autobyteus-741

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Initial baseline from the Task and the investigation | N/A | N/A | Requirements Approved; Design Ready | BEH-001…BEH-005; REQ-001…REQ-008 | Architecture Design Complete; Medium / High → `/architecture_reviewer` |
| SR-002 | Design | ARCH-REV-001 (Fail, Design Impact) | AR-001, AR-002, AR-003 (+3 recommendations) | Design Ready (SR-001) | Requirements Approved (unchanged); Design Ready | BEH-001…BEH-004; REQ-001…REQ-004, REQ-006; AC-001, AC-003…AC-005, AC-007, AC-009 | Design revised; Medium / High → `/architecture_reviewer` |
| SR-003 | Design (wording) | ARCH-REV-003 (Pass, 9.8/10) | AR-004, AR-005 (Low) | Design Ready (SR-002) | Design Ready | — | design-spec wording corrected; no re-review needed; implementation continues |

## Revision Entries

### SR-001 — Re-resolve running agents when configured MCP tools change; hold unconfirmed removals

- Phase and classification: `Initial Baseline`
- Trigger: Task autobyteus-741 (PM run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) and the founder's comment of 2026-12-06
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current status: requirements `Approved`, design `Ready`
- IDs affected: BEH-001…BEH-005, REQ-001…REQ-008, AC-001…AC-009, SCN-001…SCN-006, DEC-001…DEC-004
- Scenario basis: SCN-001…SCN-005 Supported Normal; SCN-006 Technically Possible but Unsupported/Contrived (no machinery of its own)
- Why recorded: the first coherent baseline
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`
- Supplements: `evidence/repro-741.test.ts` added; `follow-ups.md` (FU-001…FU-003) added
- Product design evidence: N/A
- Intended behavior changed: `No` prior baseline. This baseline defines the behavior.
- Approval: the Solution Designer approved the requirements within the direction (the Task asks for exactly this fix, with no `Needs user` decision). The user was informed in this conversation on 2026-12-06.
- Behavior-defining supplement versions: None
- Affected design/review basis: N/A
- Classification: `task_size=Medium`, `architectural_risk=High`. The change adds a new event source and a settled state across startup and user operations. It changes the `replaceForRun` contract and removes an early return on all five runtimes.
- Applied handoff rule: "Architecture Design Complete with … architectural_risk=High" → `/architecture_reviewer`; handoff file `solution-handoff.md`
- Downstream impact: independent architecture review, then implementation
- Remaining gaps: FU-001 (browser-tool notices, cause unknown), FU-002, FU-003; RSK-001 accepted
- Next action: architecture review

### SR-002 — Per-run confirmation, the startup-load declaration at its scheduler, the whole load wrapped

- Phase and classification: `Design Impact`
- Trigger: architecture review ARCH-REV-001 (`design-review-report.md`), from `/architecture_reviewer` (run `architecture_reviewer_fe2e026e39b743eea8ceacbd17edbbd1`)
- Triggering finding IDs: AR-001 (High), AR-002 (Medium), AR-003 (Low). All three were verified against the code (`agent-run-manager.ts:140-188`, `studio-runtime-test-server.ts:50-75`, `mcp-config-service.ts:149-166`), plus three non-blocking recommendations.
- Prior status: requirements Approved (SR-001), design Ready (SR-001)
- Current status: requirements Approved (unchanged), design Ready (SR-002)
- IDs affected: no requirement changes; the design now satisfies REQ-002, REQ-003 and AC-001, AC-003, AC-004 and AC-005 for every runtime, and keeps AC-007 and AC-009 in every host.
- Design changes:
  - **AR-001.** `ToolListUpdateService` owns per-run confirmation (DS-005):
    - a configured-tool change count, incremented synchronously by `onConfiguredToolsChanged`;
    - each run's count at its last re-resolution;
    - a removal is announced or recorded only when the tools are settled and the run is current.
    Every newly tracked run is re-resolved once inside its tracking (DS-006). A per-run apply chain serializes applies. `deliverIfBusy` runs after every apply, whatever the kind.
  - **AR-002.** The signal starts settled. `server-runtime.ts` declares the startup load through `McpConfigService.declareStartupLoad()` right after `buildStudioServer`, before the stages, listen and restore. The in-process E2E host declares nothing and stays settled.
  - **AR-003.** The whole body of `loadAllAndRegister` runs inside the replacement that completes the startup load.
  - **Recommendations.**
    - Application routes are compared by their identity fields and `declarationSnapshot.fingerprint`.
    - The `replaceForRun` comment notes that `configuredMcpToolSources` follow from the routes.
    - Tests that use `resetInstance()` are warned.
  - **The SR-001 rename is dropped.** `onDefinitionsChanged` is kept, and `onConfiguredToolsChanged` is added.
  - **Red-first tests** are added for AR-001 (a), (b) and (c), for AR-002, for AR-003, and for the start path.
- Intended behavior changed: `No`. Delivering to a busy run after every apply applies the existing "busy: now" rule of autobyteus-324 to diffs that become announceable.
- Approval impact: none; the requirements baseline SR-001 stays approved.
- Classification: unchanged, `task_size=Medium`, `architectural_risk=High` (about 14 production files).
- Applied handoff rule: "Architecture Design Complete … architectural_risk=High" → `/architecture_reviewer`; handoff file `solution-handoff.md`
- Remaining gaps: FU-001…FU-003; RSK-001 accepted
- Next action: architecture review round 2
- Architecture review result: `Pass`, ARCH-REV-002, 10.0/10 (design-review-report.md, "Round 2 Scope"). The reviewer handed off to `/implementation_engineer` with two implementation notes: keep the `tracking` entry until the first re-resolution ends; a busy run at publication may get its notice on its own.

### SR-003 — Wording corrections after ARCH-REV-003

- Phase and classification: `Refinement` (wording only)
- Trigger: ARCH-REV-003 (Pass) from `/architecture_reviewer`; findings AR-004 and AR-005, both Low
- Changes:
  - DS-001 names `ToolListUpdateService` as its only governing owner (AR-004).
  - "Dependency Rules" lists the remaining edges and where `getMcpConfigService()` is read (AR-005):
    - `server-runtime.ts` → `declareStartupLoad`;
    - `mcp-loader.ts` → `loadAllAndRegister`;
    - `ToolListUpdateService` → `AgentRun.applyDefinitionTools`.
  - The optional suggestion (`buildStudioServer` returning its `McpConfigService`) is not adopted: both reads reach the same singleton, and the start path stays as it is.
- Intended behavior changed: `No`. Design changed: `No`. Classification unchanged (Medium / High).
- Downstream: the reviewer already sent its addendum to `/implementation_engineer`, so no new handoff is needed.
