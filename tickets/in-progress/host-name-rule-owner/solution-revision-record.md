# Solution Revision Record · autobyteus-133 · host-name-rule-owner

## Revision Index

| ID | Phase | Trigger | Prior → current | Affected | Result |
| --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-133 (Round 27 of 98) | N/A → Approved | UC-001–003, REQ-001–003, AC-001–003, DEC-001–005 | The node's host-name rule moves to node-access |
| SR-002 | Design | Approved SR-001; E1–E13 | Design N/A → Ready | REQ-001–003 | Small / Low; architecture review first |
| SR-004 | Requirements + design | DI-001 (implementer, IR-001: Principle 17 in the five importers) | Ready → Ready (re-review) | Scope, REQ-004, AC-002, E12, E14, DEC-006, DEC-007, design steps 4 and sequence, FU-002 | Nine unused `export`s dropped in a second commit; test-only resets → FU-002 |
| SR-003 | Follow-up record | ARCH-REV-001 Pass 10/10, no findings | Ready → Ready | follow-ups.md FU-001 | Pre-existing NAS-80 architecture-test failure recorded and sent urgent; no requirement or design change |

## Revision Entries

### SR-001 — Requirements baseline · 2026-12-20 UTC

- Measured on this worktree's base `279813a777` (SD-01): pair gone at d1/d2/d3 (81→80, 223→222, 257→256), review no finding, typecheck at baseline, declaration emit 0 errors, ES-module emitted JS identical (moved file) and specifier-only (importers), 13 test files listed by path (128 tests passed; one gated skip, one environmental failure). Rule 12 checked: not triggered. Approved by the Solution Designer within the Task's direction; the user is told in the coordinator's conversation.

### SR-002 — Initial design · 2026-12-20 UTC

- Owner `node-access/domain` (DEC-002). Route: /architecture_reviewer → implementation → code review → validation → finalization without asking (no release; #882 hold).

### SR-003 — ARCH-REV-001 Pass; FU-001 · 2026-12-20 UTC

- The reviewer passed the design (10/10): DEC-002, the overlap check and the rule 12 verdict hold; E9's list reproduced. Reviewer's note kept for later work: `client-address.ts` already strips IPv6 brackets and a zone ID, so a future host-name change of E13's kind looks at the sibling first. FU-001 (urgent): `node-access-boundaries.test.ts:90` fails on the base because NAS-80 (autobyteus-848) is named by no test; outside this ticket; sent to the Project Task Manager at once. The implementer records it as a failure that predates the change.

### SR-004 — DI-001: Principle 17 in the importers · 2026-12-20 UTC

- The implementer (IR-001, IMP-01) found that E12 checked only the moved file: the five importers it touches carry nine `export`s nothing imports (seven types, two functions used only in their files). Re-checked by the Solution Designer (`git grep -lw`, tracked non-ticket, non-Markdown files). Decision (DEC-006, the Rounds 22–24 rule): drop them in a second commit, so commit 1 keeps its exact proofs and commit 2's emit differs from commit 1 only by the two runtime `export` keywords (AC-002 revised; REQ-004 added; scope widened to these keywords). DESIGN.md rule 11: `resetNodeBrowserAccessForTests` and `resetRemoteAccessPairingServiceForTests` are production code only tests call; they predate the round and removing them needs a test-isolation redesign across 5 test files, so they are kept and recorded as FU-002 (DEC-007, not urgent). Exports of live production code that tests import are kept. Behaviour unchanged; Small/Low unchanged. By the standing rule, the revision goes back to /architecture_reviewer. Lesson (again): the whole-file dead-code check covers every file the diff touches, including import-path-only edits.
