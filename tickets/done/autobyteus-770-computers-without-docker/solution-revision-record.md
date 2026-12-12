# Solution Revision Record — autobyteus-770

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline from the Task and investigation | N/A | N/A | Ready for Approval | UC-001…UC-010, REQ-001…REQ-010, AC-001…AC-009, DEC-001…DEC-007 | presented to the founder 2026-12-10 |
| SR-002 | Mixed (requirements + evidence) | Founder's answers 2026-12-11; probe P-1 | N/A | Ready for Approval | Approved (macOS); Linux feasibility pending P-2 | DEC-001…DEC-008, UC-008, UC-011, REQ-001, REQ-009, REQ-011, AC-001, AC-008, AC-010, QR-002…QR-005 | approved; Mac measured |
| SR-003 | Evidence | Founder 2026-12-11 "please have a full test for example the pairing"; probe P-1b | FU-770-02, FU-770-03 | Approved (macOS) | Approved (macOS); Linux pending P-2 | REQ-003, AC-002, UC-002, UC-006, UC-009, UC-010 | 739 live suites 19/19 on Lima |
| SR-004 | Requirements | Founder 2026-12-11: computers only on the extension; build the whole ticket | N/A | Approved (macOS) | Approved (macOS); Linux pending P-2 | UC-003, UC-004 (Removed), UC-005 (Removed), UC-012, REQ-006, REQ-007, REQ-012, AC-005, AC-006, AC-011, DEC-004 (Superseded), DEC-009, DEC-010 | single engine; design starts |
| SR-005 | Design (+ one requirements decision) | Architecture design; probe P-3; founder 2026-12-11 on the install card | P-3 findings 1–5; FU-770-04 | Approved (macOS); design not started | Requirements Approved (macOS); design Ready for architecture review (T-1) | design-spec.md (all); DEC-011 new; Out Of Scope line; ASM-002 Confirmed | contract C-1…C-4 validated 17/18 (18th explained); design complete for T-1 |
| SR-006 | Design | Architecture review ARCH-REV-001 Fail (Design Impact) | AR-001…AR-008 | Ready for architecture review | Ready for architecture review (round 2) | design-spec C-3, C-4, DS-001, Ownership, Overlap, Dependency Rules, Interfaces, File Mapping, Design Walk, Risks; investigation-notes and requirements wording (AR-008); FU-770-04 | all findings addressed; no intended behavior changed |
| SR-007 | Design | Implementation Design Impact (CRR-001 F-1): Lima's socket paths exceed 104 bytes inside `ctx.dir` | CRR-001 F-1, F-2 | Architecture review Pass (ARCH-REV-002) | Ready for architecture review (round 3) | design-spec C-1, C-2 (`ctx.shortDir`), DS-001, Ownership Map, File Mapping, Design Walk | short folder per extension in the app data; account names up to 34 characters |
| SR-008 | Design | Code review CRR-003 (failure origin of API/E2E round 1): FO-1 Design Impact, FO-2 Unclear | FO-1, FO-2 | Architecture review Pass (ARCH-REV-003) | Ready for architecture review (round 4) | design-spec C-2 (stop cancels a start), DS-004, UC table, Ownership, Interfaces, File Mapping, Design Walk | core lets go of the engine before its provider stops; Remove/Update only after a finished stop |
| SR-009 | Design | Architecture review ARCH-REV-004 Fail (narrow) | AR-009, AR-010, AR-011 | Ready for architecture review (round 4) | Ready for architecture review (round 5) | design-spec C-2, DS-004 step 3, Interfaces, Tests row, Design Walk, implementation notes | the listener never waits on the engine queue; the lifecycle stop never waits behind an action |
| SR-010 | Requirements (scope) | Founder 2026-12-12: the Linux part goes to the Linux node's team; this ticket closes with the Mac part | DEC-013, FU-770-08 | T-1 delivered (DR-001); T-2 planned here | Complete (T-1); Linux moved out | UC-011, REQ-011, AC-010 (Moved); Scope Guardrail; design status | ticket closes with T-1 |

## Revision Entries

### SR-001 — Recommendation and requirements baseline

- Phase and classification: Requirements, Initial Baseline
- Trigger: Task autobyteus-770; founder 2026-12-10 "please continue"
- Prior status: N/A
- Current status: Ready for Approval; design not started
- Affected IDs: all listed above
- Why: first coherent baseline for the founder's approval
- Canonical sections: requirements-doc.md (all), investigation-notes.md (all)
- Intended behavior changed: N/A (baseline)
- Approval: pending the founder's own words; DEC-001, DEC-002, DEC-003, DEC-006, DEC-007 need him
- Remaining gaps: P-1 measurements (U-1…U-4), QR-002's bound
- Next action: founder's answers; run P-1 if he says yes; then record approval

### SR-002 — Founder's decisions, Linux added, Intel dropped, Mac measured

- Phase and classification: Mixed, Refinement
- Trigger: founder 2026-12-11: Intel dropped ("We don't have to consider Intel…"), Linux added ("many people have Linux machine as well … Linux part on Linux machine"), Windows later ("Windows I'm not sure, because our product currently do not even support Powershell"), then "I trust your technical understanding and recommendation" after the Lima/Podman and microVM comparisons; PM 2026-12-11 on the Linux machine
- Prior status: Ready for Approval (SR-001)
- Current status: Approved for macOS; REQ-011/AC-010 (Linux) approved in intent, feasibility pending P-2
- Affected IDs: DEC-001…DEC-003, DEC-006, DEC-007 Decided; DEC-008 new; UC-011, REQ-011, AC-010 new; UC-008, REQ-009, AC-001, AC-008 changed (Intel, Linux); QR-002 bound set (≤ 30 s), QR-003 updated, QR-005 new; U-1…U-4 resolved
- Evidence: P-1 on the founder's Mac (investigation-notes Runtime findings; evidence/P-1/)
- Intended behavior changed: Yes (hosts), approved by the founder
- Approval: the founder, quotes above, in the Solution Designer's conversation
- Remaining gaps: P-2 on Linux (waits for the founder's yes via the PM); the pairing exchange on the engine (network proven, exchange unchanged code) for the build's validation
- Next action: P-2 when approved; then hand the result to the PM

### SR-003 — Full live test on the Lima engine (P-1b)

- Phase and classification: Evidence (no intended behavior changed; no renewed approval)
- Trigger: founder 2026-12-11 "Yeah please have a full test for example the pairing like what you're saying which hasn't been tested"
- Finding IDs: FU-770-02 (test vault Anthropic key at its usage limit; urgent, sent; the founder replaced the key the same day), FU-770-03 (CMP-02 passes without content)
- Result: plain 4/4, with AutoByteus 8/8 (5/8 before the key was replaced, all three failures the key), desktop 7/7; product code and tests unchanged, one PATH shim for the platform gate
- Canonical sections changed: investigation-notes (P-1b), requirements-doc REQ-003 feasibility
- Remaining gaps: P-2 on Linux (waits for the founder's yes through the PM)
- Next action: P-2 when approved; then the result to the PM

### SR-004 — Computers only on the Computer Engine; the ticket goes on to design and build

- Phase and classification: Requirements, Refinement (the founder's change of intended behavior)
- Trigger: founder 2026-12-11: "I think this solution may be better right instead of using docker for the computers because then user can directly install the extension you know"; after my answer (benefits and costs, one confirmation question): "Okay since your data investigation and you also think it's better now I think we can start to work on it now work on this extension"; "I mean work on this ticket maybe not just the extension right"
- Changed: UC-004 and UC-005 Removed (Docker Desktop no longer used for computers); UC-003, REQ-006, REQ-007, AC-005, AC-006 rewritten; UC-012, REQ-012, AC-011 new (one-time cleanup of Docker Desktop computers at the update); DEC-004 superseded by DEC-009; DEC-010 (refusal renamed `COMPUTER_ENGINE_UNAVAILABLE`)
- Intended behavior changed: Yes; approved by the founder (his words above). PM informed 2026-12-11 that the Task's "no build" is replaced by his decision.
- Next action: architecture design (contract first), then the team's route

### SR-005 — Architecture design for T-1, its contract validated (P-3), the install card decided

- Phase and classification: Design (initial design), with one requirements decision of the founder (DEC-011)
- Trigger: SR-004's next action; the founder's contract-first rule (DESIGN.md rule 13); the founder 2026-12-11 on how the user is asked to install: "there's another ticket … to display specific things cards … for specific error", then "maybe we can develop independently … maybe we can do ourselves do our jobs"
- Evidence: P-3 2026-12-11 (design-spec Data Contract Validation; evidence/P-3/): 17 of 18 steps passed; the 18th did not fail as planned because Lima creates a missing host folder (finding 2)
- Design decisions: role `computer-engine` with actions `start {hostFolders}` → `{dockerCommand, dockerHost, dockerConfig}` and `stop`; contract version 3; new owners `ComputerEngine` (engine state and its queue) and `ComputerEngineRole` (provider lookup and strict reading); `ExtensionManager.onStopped`; the availability rule moved to one domain function; shared-folder roots; computers folder as real path; platform gate removed; reason `computer_engine_stopped`; sealed migration `20261211_remove_docker_desktop_computers`; rootful Docker inside the VM from static binaries (finding 1)
- Requirements changed: DEC-011 added (this ticket delivers the refusal with its stable code; the install card belongs to the error-card ticket in the 8001 node; FU-770-04); an Out Of Scope line. Decided by the founder, his words above. No UC/REQ/AC changed.
- Classification: Large, High risk → architecture review
- Remaining gaps: T-2 (Linux) needs P-2 and a narrow design revision; P-2 waits for the PM's "approved" for ryan-ai-linux
- Next action: architecture review of T-1

### SR-006 — Design revision after ARCH-REV-001

- Phase and classification: Design, Design Impact (from architecture review)
- Trigger: ARCH-REV-001 (`design-review-report.md`), Fail, score 9.3
- Findings: AR-001 (refusal without a catalog entry), AR-002 (interrupted Install, failed Update), AR-003 (planned dependency graph), AR-004 (`updateOf` third copy), AR-005 (walk row), AR-006 ("updating" message route), AR-007 (migration folder and prerequisite), AR-008 ("rootless" wording)
- Changes: see design-spec "SR-006 changes". Two generic extension-framework rules are added for REQ-004: `stopAll` also stops a part that is installing, and the start sweeps installs that never finished.
- Intended behavior changed: No. Every change carries approved requirements: REQ-004 (an interrupted Install leaves nothing behind), REQ-007/REQ-009 (the right refusal), REQ-008. Offline on a host without a build, the refusal says the list of extensions cannot be read rather than guessing the platform; REQ-007 is met when the list can be read.
- Next action: architecture review round 2

### SR-007 — The engine's short folder (`ctx.shortDir`)

- Phase and classification: Design, Design Impact (from implementation, after code review CRR-001 F-1)
- Trigger: implementation engineer IR-002, 2026-12-11. Lima 2.3.1 refuses socket paths of 104 bytes or more, measured after resolving symlinks. With the default data folder, Install fails for account names of 9 characters or more. Inside `ctx.dir`, 12 characters is the best possible.
- Options weighed: A (accept the limit, at most 12 characters: narrows REQ-001 for many real names); B (a short folder outside `ctx.dir`); C (shorter folders for every extension). Chosen: B, inside the app data folder (`<app data>/vm/<6 hex>`), given by role and deleted by core. Up to 34 characters with the default data folder; longer names are refused at Install with the reason.
- Intended behavior changed: No. REQ-001's "every Apple-silicon Mac" holds for every account name up to 34 characters (macOS short names are typically far shorter). The remainder is refused clearly at Install, which REQ-004's "knows before" supports. The founder is informed.
- Next action: architecture review round 3 (narrow), then implementation

### SR-008 — Core lets go of the engine before its provider stops

- Phase and classification: Design, Design Impact (code review CRR-003 on API/E2E API-REV-001)
- Trigger: API/E2E on a real VM. CEL-11: Off while a computer starts leaves its record `removing` until the next node start. The CEL-10 probe: Remove during the VM's boot deletes the booting instance, leaves `<id>/` and the `state.json` entry, and leaves `limactl hostagent` running.
- Root: DS-004 announced the stop after the part stopped, and `unload` went on after a stop that only ran out of time.
- Decision: listeners before the stop, awaited and bounded; `release()` at once with an epoch; the package's stop cancels a start; Remove and Update only after a finished stop. FO-2's authority question: Off, Update and Remove during a computer's start or the VM's boot are supported workflows (AC-007; the user may click them at any time).
- Intended behavior changed: No (AC-007 now holds in these cases)
- Next action: architecture review round 4; then implementation, source review, API/E2E reruns CEL-11 and makes CEL-10 durable

### SR-009 — Narrow revision of SR-008 after ARCH-REV-004

- Phase and classification: Design, Design Impact (architecture review)
- Findings: AR-009 (the listener's removals waited in the engine queue behind the start they end, so every Off/Update/Remove during a boot hit the 5 s bound), AR-010 (the lifecycle stop queued behind a `stop` action, so Remove/Update could fail with a spurious `EXTENSION_STOP_FAILED`), AR-011 (stale names)
- Changes: see design-spec "SR-009 changes"; SR-008's direction unchanged
- Intended behavior changed: No
- Next action: architecture review round 5

### SR-010 — The Linux part moves to its own Task; this ticket closes with the Mac part

- Phase and classification: Requirements (scope), the founder's decision
- Trigger: founder 2026-12-12 (DEC-013, quoted in the requirements)
- Changes: UC-011, REQ-011 and AC-010 are marked Moved; the Scope Guardrail is updated; the design status is Complete for T-1; FU-770-08 and `linux-slice-handoff.md` carry the Linux context
- Intended behavior changed: Yes for this ticket's scope (the founder's decision); no change to what T-1 delivered
- Next action: the PM creates the Linux Task and passes it to the Linux node's PM; follow-ups sent; delivery archives the ticket
