# Solution Revision Record: autobyteus-978

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline from the Task's user words | N/A | N/A | Approved | REQ-001 to REQ-008, AC-001 to AC-013, DEC-001 to DEC-004 | Baseline |
| SR-002 | Requirements | Design walk | N/A | Approved | Approved | REQ-004, AC-005, AC-012 | Wording made exact |
| SR-003 | Design | First complete design | N/A | N/A | Ready | All | Design spec, investigation notes, prototype |
| SR-004 | Design | The user, 2026-12-27: show in the data contract where each thing is stored and its structure | N/A | Ready | Ready | None | `data-contract.md` |
| SR-005 | Requirements, Design | ARCH-REV-001 (`Fail`, Design Impact) | AR-001 to AR-007 | Ready | Ready | UC-013 (added, preserved), REQ-005; D-7, D-8 | All seven resolved |
| SR-006 | Design | autobyteus-204 removes migrations this design names (found while handling FU-003) | N/A | Ready | Ready | D-8, prerequisites | Steps for the ticket that merges second |
| SR-007 | Design | autobyteus-204 merged into `personal` (`dc1bebabed`) | N/A | Ready | Ready | D-8 ended; prerequisites are two | The steps of SR-006 are in effect |
| SR-008 | Design | CRR-001 (`Fail`, Design Impact) | CR-001; CR-002 (Removal Plan) | Ready | Ready | D-9 (new), Migration Plan step 7, F-13 to F-18 | The migration corrects the paths a moved run stores about itself |
| SR-009 | Requirements, Design | CRR-003 (`Fail`, Design Impact), API-REV-001 | CR-003; CR-004 (file mapping) | Ready | Ready | REQ-003, AC-003, DEC-005 (new) | Accepted and stated per runtime; no code |

## Revision Entries

### SR-001: requirements baseline

- Classification: `Initial Baseline`
- Trigger: Project Task `autobyteus-978`, with the user's words of 2026-12-26 and 2026-12-27; input from the `autobyteus-973` analysis
- Intended behavior changed: `Yes`
- Approval: Solution Designer within the direction (user informed). The user asked for the same structure as the platform in the application's folder, left global memory open, and left the way to the team.
- Correction: the 973 analysis advised leaving the work journals. The traced cost is moderate, so they move too (DEC-001).

### SR-002: exact wording

- Classification: `Refinement`
- Why: the node keeps one search index, so the note on indexing progress counts the whole index; the words reported as not found are judged on the asker's memory. While an earlier migration waits, new application runs stay in today's place too, and all of it moves together.
- Sections changed: Requirements REQ-004, AC-005, AC-012
- Intended behavior changed: `No` change of direction. Approval: as SR-001.

### SR-003: first complete design

- Classification: `Initial Baseline` of the design
- Sections: `design-spec.md`, `investigation-notes.md`, `follow-ups.md` (FU-001), `prototype/memory-homes-prototype.patch`
- Task size and risk: `Large`, `High` (moves stored runs once; changes where every run is looked up)
- Handoff: Architecture Design Complete, to `/architecture_reviewer`
- Remaining gaps: none
- Next action: independent architecture review

### SR-004: the data contract as its own document

- Classification: `Refinement` of the design's documents
- Trigger: the user asked that the data contract show where each thing is stored and its structure
- Changed: new `data-contract.md`; the design spec's Data Contract section links to it. No decision changed.
- Intended behavior changed: `No`
- Downstream: the architecture reviewer gets the addition

### SR-005: architecture review, round 1

- Classification: `Design Impact` (all seven findings checked in the code and accepted)
- Trigger: `design-review-report.md`, ARCH-REV-001
- Intended behavior changed: `No`. The requirements said that no application run can delegate to a shared agent. That holds only for runs an application started; the user-started one is now UC-013, preserved as today.

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-001 | The attachment check uses the home of the file | Mapping, Interfaces, Design Walk, tests |
| AR-002 | Requirements corrected; received files accept a folder in any home | UC-013, Mapping, Design Walk, tests |
| AR-003 | The two index migrations keep rows of runs in an application's home; every migration that can be run again is classified. One more writer was found, broken on the base for all teams: FU-002, sent (Task autobyteus-982) | D-7, D-8, "Earlier migrations run again" |
| AR-004 | Proof only; run records in every home are read; fixtures F-11 and F-12 | Migration Plan step 5 |
| AR-005 | The scanner is given its folders by the composition | Dependency Rules, Interfaces |
| AR-006 | All edges listed. The rule is given two functions and is bound by each host before its server is built; unbound it throws. `agent-memory` gets no edge to `application-storage` or `application-bundles` | Structural triggers, Ownership Map, Dependency Rules |
| AR-007 | `record` described, as a derived copy | `data-contract.md` 6 and 8 |

- Task size and risk: unchanged, `Large`, `High`
- Next action: architecture review, round 2

### SR-006: together with autobyteus-204

- Classification: `Refinement`. Intended behavior changed: `No`. Task size and risk unchanged.
- Trigger: FU-003 was given to autobyteus-204, which removes the 72 migrations v1.5.14 shipped; this design names most of them as prerequisites.
- Changed: design spec, "Together with autobyteus-204". Nothing changes on this branch until autobyteus-204 is in `personal`; then the listed parts are removed, which only takes code away.

### SR-007: autobyteus-204 is merged

- Classification: `Refinement`. Intended behavior changed: `No`. Task size and risk unchanged; code is only taken away.
- Trigger: `/project_task_manager`, 2026-12-27; checked: `dc1bebabed` is in `origin/personal`.
- In effect: the table and merge notes in the design spec, "Together with autobyteus-204". Its designer checked them against the new code: both remaining prerequisites are registered.
- FU-002 (Task autobyteus-982) is resolved by the removal of that migration.

### SR-008: code review, round 1

- Classification: `Design Impact` (CR-001 checked in the code and accepted: a user who continues a conversation with a picture after the update meets it every time)
- Trigger: `code-review-report.md`, CRR-001
- Intended behavior changed: `No`. REQ-005 and REQ-007 already ask that moved runs work as before. The requirements now name the one accepted remainder: an old path inside the text of an old conversation.
- What was wrong: the design took "attachments are relative to the run folder" as a fact without tracing it. A written rule in `agent_memory.md` said the opposite.

| Finding, Required Point | Resolution | Where |
| --- | --- | --- |
| CR-001, 1: a list of every such path, each decided | Table "Stored paths": four rewritten, the rest kept with a reason | Migration Plan |
| CR-001, 2: pinned media reach the model | The migration rewrites the fields, for all four files by one rule | D-9, step 7; the alternatives are in the Rejection Log |
| CR-001, 3: a stop in between is repaired | Step 7 looks at every run in an application's home at each attempt | Step 7, "Stopped or failed in between" |
| CR-001, 4: tests with media, Agent run and Team member, resumed | F-13 to F-18, up to the request that is sent | Guidance |
| CR-002: the leftover `storedMemoryDir` | Added to the Removal Plan; a Local Fix for the implementation | Removal Plan, file mapping |

- Also checked: resuming a moved run on each runtime, Antigravity with the real program (Investigation, Probe Findings).
- Task size and risk: unchanged, `Large`, `High`
- Next action: architecture review, round 3

### SR-009: failure-origin review of API-REV-001

- Classification: `Design Impact` (CR-003 is real: a user goes on in an old conversation after the update)
- Trigger: `code-review-report.md`, CRR-003
- Decision: DEC-005, accept as a limit. Checked for it: the SDK's own description of `snapshot` and Anthropic's page "Modifying system prompts" (read 2026-12-27): keep recording on in production; tell changes in the conversation.
- Intended behavior changed: `Yes`, narrowed: REQ-003 and AC-003 now say what holds for a conversation begun before the update. The same limit was already accepted for two runtimes (AR-010). Approval: Solution Designer within the direction, user informed in this round's message.
- DeepSeek Harness (API-08): same decision, same place.
- Shared agents (observation of API-11): stated under "Accepted".
- CR-004: Local Fix, two documents; added to the file mapping with the three documents CR-003 touches.
- FU-008: my note on the better way added; not urgent, sent when the ticket leaves the team.
- What was wrong: the walk stopped at what AutoByteus passes and did not ask what the runtime shows the model.
- Task size and risk: unchanged, `Large`, `High`
- Next action: architecture review of this delta, then the implementation round (documents, one test)
