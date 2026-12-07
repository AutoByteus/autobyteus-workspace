# Solution Revision Record: autobyteus-738 (ios-1515-demo-fixes-738)

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-738; PM message 2026-12-05; D-1 measurement | 734 D-4, D-3, D-1, D-2 (FU-001..004) | N/A | Requirements Approved; Design Ready | BEH-001..006; REQ-001..010 | Baseline requirements and design; routed by the handoff rules |
| SR-002 | Requirements | PM reply to the DEC-004 notice, 2026-12-05 | DEC-004 | Approved; Ready | Approved; Ready | REQ-008, AC-011, AC-015 | DEC-004 approved with verification conditions; design unchanged |
| SR-003 | Mixed | Task comment 2026-12-07 (FU-REL13-01) | FU-REL13-01 | Approved; Ready | Approved; Ready | REQ-011, AC-016, DEC-007 | The scan test waits for the demo, not the 0.7 s hint; one test file |

## Revision Entries

### SR-001: baseline (requirements and design)

- Phase and classification: `Initial Baseline`
- Trigger: Project Task autobyteus-738 from `/project_task_manager`; the PM's follow-up of 2026-12-05 (no hurry; keep the 734 probes runnable); the D-1 measurement on a throwaway real node (investigation-notes D-1)
- Triggering finding IDs: 734 D-4/FU-001, D-3/FU-002, D-1/FU-003, D-2/FU-004
- Prior status: N/A
- Current status: `requirements-doc.md` Approved; `design-spec.md` Ready
- IDs affected: BEH-001..006, REQ-001..010, AC-001..014, SCN-001..005, DEC-001..006
- Scenario basis: all Supported Normal Scenarios
- Why recorded: first coherent baseline
- Canonical sections: all (new)
- Supplements added: `probe-rerun-guide.md`; `evidence/d1/*`
- Product design evidence: none (no Product Design request)
- Intended behavior changed: N/A (baseline)
- Approval: Solution Designer within the direction (the Task names all four items and their direction; no decision needs the user), user informed in the Solution Designer conversation, 2026-12-05. DEC-004 tells the PM first that D-1 and D-2 change the `/mobile` bundle a node serves (Task: "say so first"); the notice goes with the handoff, before implementation starts
- Supplement approval: `probe-rerun-guide.md` with SR-001
- Design basis invalidated: N/A
- Classification: `task_size` Medium, `architectural_risk` Low (design-spec)
- Applied handoff rule: "Architecture Design Complete with task_size=Small or Medium and architectural_risk=Low" → `/implementation_engineer`, with `solution-handoff.md` (2026-12-05). The PM got the DEC-004 notice and the 734 evidence correction at the same time
- Downstream impact: implementation in the ticket worktree; validation (re-check) in its own detached worktree of the merged/validated commit (lesson L9)
- Remaining gaps: ASM-001 (implementation measures on iOS), ASM-002 (re-check), FU-738-002 (no iOS 27 runtime)
- Next action: hand off per `get_handoff_rules`

### SR-002: the PM's conditions on DEC-004

- Phase and classification: `Refinement` (verification only)
- Trigger: the PM's reply of 2026-12-05 to the DEC-004 notice. It approves D-1/D-2 as a `/mobile` page change on the direct route, with conditions: (a) the validation says how the 16 px composer and the scroll restore were checked not to worsen Android's WebView (an emulator run of the same walk if available, otherwise untested with its risk) and a desktop-width page (composer unchanged); (b) the change stays inside `/mobile`; (c) no other behavior change. The web part reaches real nodes only with the next release, which the founder decides
- IDs affected: REQ-008 (wording), AC-011 (desktop-width check), AC-015 (new: Android WebView)
- Intended behavior changed: `No` (the conditions were already the design's intent; they become explicit checks)
- Approval: the PM for the founder (approval of DEC-004 and its conditions); Solution Designer within the direction for the AC wording
- Design: unchanged; the design spec's Risks name AC-011 and AC-015
- Downstream impact: implementation (keep the change under the `/mobile` root, a desktop-width check), API/E2E (AC-015, AC-011 in the re-check). Sent to `/implementation_engineer`, which holds the package
- The PM also asks that `probe-rerun-guide.md` stays runnable: the stable tag's pre-submission check will use it

### SR-003: the scan test (FU-REL13-01)

- Phase and classification: `Refinement` (an added in-scope item, test-only)
- Trigger: the Task's comment of 2026-12-07 and the PM's message: `DemoUITests.testScanningTheDemoCodeOpensTheDemo` waits for the 0.7 s "Demo code found" hint and failed the beta.13 iOS job on attempt 1
- IDs affected: REQ-011, AC-016, DEC-007 (new); design-spec file mapping row for `DemoUITests.swift`
- Intended behavior changed: `No` for the product (the scanner is unchanged); the test asserts the lasting outcome instead of the hint
- Approval: Solution Designer within the direction (the Task's comment names the fix: "wait for the demo to open (or another state that stays)")
- Classification: unchanged (`Medium`, `Low`)
- Also found: `testFirstScreen` "Failed to terminate" in the same attempt (FU-738-003); `origin/personal` moved past the base in nearby files (investigation-notes)
- Downstream: added to the package for `/implementation_engineer`, delivered to its queue (the PM: "for when your implementation engineer can work again")
