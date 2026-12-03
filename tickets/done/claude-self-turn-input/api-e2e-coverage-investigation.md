# API/E2E Coverage Investigation — autobyteus-695 (`claude-self-turn-input`)

## Basis

- Requirements: `requirements-doc.md` (REQ-001..005, AC-001..007, DEC-001..003).
- Design: `design-spec.md` (SR-003).
- Implementation: IR-001 (`4ee91427f6`, `9974d1381a`), IR-002 (`1c5bb8da07`). Code review CRR-002 Pass (Medium / High, round 2).
- What must be proven at the real boundary: AC-006 live. A Claude run's own wake turn and a user message close together: the message is answered, with no error card and no failed input. Then the Team-member variant. Optional: Grok Build.
- Quiet window (PM, 13:25 to about 14:15 CET, for 688's timing probes): no heavy run until the Solution Designer says it has ended.

## Reuse of recorded results (references/reusing-test-results.md)

| Recorded | Ran on | Since then | Decision |
| --- | --- | --- | --- |
| IMP-01/02 repro red on base, green after (AC-001..003) | base `45d6be03be`; `4ee91427f6` | IR-002 changed the admission state, the input contract and the ACP backend, not the Claude tracker; IMP-09 reran the repro at `1c5bb8da07` | Stands (IMP-09) |
| IMP-09 targeted (AC-001..005, R-1), IMP-10 typecheck, IMP-11 mutation, IMP-12 affected units | `1c5bb8da07` (current code) | nothing | Stands |
| IMP-05b mutations | `4ee91427f6` | B was the finding fixed by IR-002; A and C still bear on the code | A and C stand; B superseded by IMP-11 |
| IMP-04 affected units, IMP-08 full unit | `4ee91427f6` | IMP-12 reran the touched layers at `1c5bb8da07`; IR-002 also changed `live-e2e-harness.test.ts` | Stands, apart from rerunning `live-e2e-harness.test.ts` |
| IMP-07 AgentRun integration (hand-built `TURN_STARTED`) | `4ee91427f6` | IR-002 changed the admission AgentRun uses | Rerun |

## Planned cases

| Case | Covers | Surface | Kind |
| --- | --- | --- | --- |
| V-01 | AC-007 (integration) | rerun IMP-07's files and `live-e2e-harness.test.ts`; server typecheck with my new suite | Existing |
| V-02 | AC-006, AC-001..003 live | new `claude-self-turn-input.e2e.test.ts` STI-01: standalone run, both CLIs, idle and loaded | Durable (new) |
| V-03 | AC-006 Team (REQ-004) | STI-02: the Team's coordinator on the team stream, idle and loaded | Durable (new) |
| V-04 | AC-005 live (optional) | Grok Build: a background command wakes the agent while a message is sent | Live probe, if feasible |
| V-05 | AC-007 live regressions | existing Claude live suites around self-started turns (`claude-self-started-turn-lifecycle`) | Existing |

## Added during execution

- STI-03: STI-01/02 pass on base too. They send messages only after the wake turn has started, where AgentRun already knows the turn. The defect needs a message claimed as a new turn while the run looks idle, with Claude starting and ending its own turn during the claim (investigation, cause 2–5). STI-03 makes that happen: Monitor events every few seconds, a message each time the run is idle, and a slower new-turn claim. It fails on base with the founder's error.
- V-07 Grok Build: the case where messages arrive during Grok's own turn, and a "late" case (a slower claim during which Grok starts its own turn), run on base and head.
- FU-001: the existing lifecycle suite fails the same way on base (urgent; sent to the Solution Designer).
