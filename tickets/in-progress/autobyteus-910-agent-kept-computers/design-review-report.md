# Design Review Report: Agents stop computers and create ones that stay (autobyteus-910)

**Latest: round 3, ARCH-REV-003, `Pass` (9.95).** AR-001 to AR-004 are resolved. One Low, AR-005: the new `current` has the name of an existing method. Implementation can fix it in passing.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-003, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-004). Supplements: none. Also read: `follow-ups.md`, `handoff-design.md`, repository `DESIGN.md`.
- Relevant solution revisions: SR-001 to SR-004. Review record: `architecture-review-revision-record.md`, `ARCH-REV-003`. Prior round: ARCH-REV-002 (Fail).
- Trigger: Architecture Design Complete, round 3, from `/solution_designer`.
- Evidence basis: commit `877c1bee45`; its source code equals `2adb47d78c`. Code was read; no test and no Computer Engine was run. Paths below are under `autobyteus-server-ts/src/computers/` unless noted.

## Prior Findings

| Finding | Status | Checked |
| --- | --- | --- |
| AR-001, AR-002, AR-003 | Resolved in SR-003 | Unchanged since round 2 |
| AR-004 | Resolved | `KeptComputers.current(id)` gives `null` for a record that is missing or `removing`. It decides the sentence after `COMPUTER_START_INTERRUPTED`, and the answers of `stopIn` and of a finished creation. The order holds: `delete` has written `removing` before it ends the start, so a read after the interruption sees it. Two tests hold Docker's `remove` |

## Routing Classification Review

Medium / High: confirmed. The agent tool contract changes, and one agent's stop can meet another agent's command. Independent review required: Yes.

## Use Cases And Behavior Basis

Basis: `Confirmed`. UC-001 to UC-011 are represented and agree with the design. The changed edge outcome in REQ-005 is recorded as approved by the Solution Designer within Ryan's direction.

## Data Contract And Persisted Data

- Tool inputs, answers and `COMPUTER_IN_USE`: Pass. `computers.json`: `Not Affected`. Pass.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spines DS-001 to DS-004 | Pass. An agent's stop never ends a running command, in any order |
| Boundaries | Pass. `ComputerManager` asks `KeptComputers`; tools and routes still call only `ComputerManager` |
| Ownership and overlap | Pass. One cleanup of a creation (`takeBack`), one read for answers after a wait (`current`), one text for "4 running" |
| Dependency graph | Pass. No new edge since round 2, and none closes a cycle |
| Interfaces | Pass, with AR-005 |
| Shared structures, file mapping, removal | Pass |

## Design Walk Verdict

`Pass`. Walked again for this round: the user's Delete during a creation, during an agent's stop, and just after a creation finished.

## Material Premise Validation

MP-1 to MP-3 were established in rounds 1 and 2 and are handled by the design. No new premise.

## Findings

### AR-005 — Low — category 7: the new `current(id)` has the name of an existing method

- Design Impact. Within Approved Scope. Changes approved behavior: No. Blocks implementation: No.
- `computer-kept.ts` l.359 already has a private `current(computerId, signal)`, used by the start sequence. It refuses unless the record is `starting`; the new one returns `null`. TypeScript doesn't allow both under one name without merging them.
- Also, `ComputerManager.stopIn` calls the new method, so it belongs in the design's interface table, and it can't be private.
- Required update: give the new method its own name, for example `remaining(id)`, and leave the existing one as it is.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 9.5 | AR-005 (Low) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 9.95 / 10. Every category is at 9.5 or higher.

## Review Decision

`Pass`.

## Classification

N/A.

## Recommended Recipient

`/implementation_engineer`.

## Residual Risks

- The `create_computer` card's "Open computer" leads, in a browser, to a tab without the computer, because the Computers tab shows kept computers only in the desktop app (rule of autobyteus-808).
- Programs a command leaves running in the background don't count as "in use". An agent's stop ends them; the tool text says so.
- `computer-manager.ts` has 470 lines and gains `stopIn` and the command count. Watch its size.
- AC-001 needs its run on the real Computer Engine, from a test-owned node.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-003, SR-004 at `877c1bee45`).
- Material-Premise Gate: `Pass`.
- Score: overall 9.95. Category 7 = 9.5 (AR-005, Low); all others 10.
