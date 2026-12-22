# Design Review Report: Agents stop computers and create ones that stay (autobyteus-910)

**Latest: round 2, ARCH-REV-002, `Fail` (9.8), Design Impact.** AR-001, AR-002 and AR-003 are resolved. One new Medium finding, AR-004: when the user deletes a computer while an agent creates or stops it, the agent is told that it still exists. The fix is one condition in two places.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-003, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-003). Supplements: none. Also read: `follow-ups.md`, `handoff-design.md`, repository `DESIGN.md`.
- Relevant solution revisions: SR-001 to SR-003. Review record: `architecture-review-revision-record.md`, `ARCH-REV-002`. Prior round: ARCH-REV-001 (Fail).
- Trigger: Architecture Design Complete, round 2, from `/solution_designer`.
- Evidence basis: commit `8495307189`; its source code equals `2adb47d78c`. Code was read; no test and no Computer Engine was run. Paths below are under `autobyteus-server-ts/src/computers/` unless noted.

## Prior Findings

| Finding | Status | Checked |
| --- | --- | --- |
| AR-001 | Resolved | REQ-005, UC-008, AC-006 and the DS-001 table name the same ends: failed start, folders that cannot be made, Stop, engine stop, Delete, AutoByteus closing. `takeBack` covers the failed `mkdir`, for the user's creation too. `delete` works from any state and awaits a start, so it can carry `takeBack`. The new folder belongs to an ID made in the same call, so removing it can't touch older files |
| AR-002 | Resolved | Each of the four refusals has its final text, and its advice works: `autobyteus-shared` is always a listed name; the limit and name texts fit an agent and the dialog |
| AR-003 | Resolved | `isRunActive` everywhere |

The two small cases of round 1 are now in DS-002. AR-004 is about how one of them is detected.

## Routing Classification Review

Medium / High: confirmed. The agent tool contract changes, and one agent's stop can meet another agent's command. Independent review required: Yes.

## Use Cases And Behavior Basis

Basis: `Confirmed`. All use cases, UC-001 to UC-011, are represented. The changed edge outcome in REQ-005 is recorded as approved by the Solution Designer within Ryan's direction.

| UC | Design alignment | Review status |
| --- | --- | --- |
| UC-001 to UC-007, UC-009 to UC-011 | Pass; UC-002 has AR-004 when the user deletes the computer during the stop | Confirmed |
| UC-008 | Fail for Delete only (AR-004) | Needs Correction |

## Data Contract And Persisted Data

- Tool inputs, answers and `COMPUTER_IN_USE`: Pass. `computers.json`: `Not Affected`. Pass.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spines DS-001 to DS-004 | Pass. DS-004 is unchanged: an agent's stop never ends a running command, in any order |
| Boundaries | Pass |
| Ownership and overlap | Pass. `takeBack` is the one cleanup of a creation; `runningFullForCreation()` is the one text for both creations |
| Dependency graph | Pass. The one new edge, `computer-refusal.ts` to `computer-settings.ts` for the limit, closes nothing: neither file imports anything today |
| Interfaces, shared structures, file mapping, removal | Pass |

## Design Walk Verdict

`Fail`, for AR-004.

## Material Premise Validation

### MP-3 — the user deletes a computer while an agent creates it

- Contract: UC-008, AC-006 (c). Basis: `User`.
- Path: the named computer is in the user's list while it starts, about 2 minutes the first time, and he can delete it there. `KeptComputers.delete` writes `removing`, ends the start, waits for it to settle, and only then removes the container and volumes, and last the record.
- State reached: the start is refused with `COMPUTER_START_INTERRUPTED` while the record is still there as `removing`. `createForRun` reads the record at that moment.
- Consequence: by the design's rule, "present or gone", the record is present. The agent is told "It stays in the user's list, stopped: run_in_computer starts it", but the computer is being deleted.
- Reachability: `Reachable`. This is the normal order of a Delete, not a rare race.

## Findings

### AR-004 — Medium — category 11: a computer being deleted is read as one that stays

- Design Impact. Within Approved Scope. Changes approved behavior: No. Protects UC-008, AC-006 (c), UC-002. Premise MP-3.
- Evidence: `computer-kept.ts`, `delete`: the record goes in its last step, after `await settled` and Docker's removal. DS-001: "reads the record once: present or gone decides the sentence it adds".
- The same in DS-002: `stopIn` refuses only when it "finds no record". When the user deletes the computer during an agent's stop, the record can still be there as `removing`, and `usableComputerOf` shows that state as "stopped". The agent is told that the stop succeeded and the computer is kept.
- Required update: in both places, a record that is `removing` counts as gone. DS-002 already says this for a command, and `requireUsable` and `list_computers` do it today. Add to the tests: hold Docker's `remove` during the Delete, and check the message.
- Proportionate: one condition in two places.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-004 (Medium) |

Overall: 9.8 / 10. Category 11 is below 9.5.

## Review Decision

`Fail`.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- The `create_computer` card's "Open computer" leads, in a browser, to a tab without the computer, because the Computers tab shows kept computers only in the desktop app (rule of autobyteus-808).
- Programs a command leaves running in the background don't count as "in use". An agent's stop ends them; the tool text now says so.
- `computer-manager.ts` has 470 lines and gains `stopIn` and the command count. Watch its size.
- AC-001 needs its run on the real Computer Engine, from a test-owned node.

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-002, SR-003 at `8495307189`), Design Impact.
- Material-Premise Gate: `Pass` (MP-3 reachable).
- Score: overall 9.8. Category 11 = 8 (AR-004); all others 10.
