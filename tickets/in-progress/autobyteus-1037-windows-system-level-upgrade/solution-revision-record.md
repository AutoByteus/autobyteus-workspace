# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task, investigation, the user's question | N/A | N/A | Approved | All | Baseline: the server package asks for the level it needs; no new Linux |
| SR-002 | Design | SR-001 approved | N/A | N/A | Ready | All | Two levels, a run check in the release, a sentence of its own for Windows |

## Revision Entries

### SR-001: Requirements baseline

- Classification: `Initial Baseline`
- Trigger: autobyteus-1037; probes P-01 to P-07; the user's question of 2026-12-30 why the whole Linux must be replaced
- Decision that differs from the Task's suggestion: the Linux is not rebuilt (DEC-001). The Task's three wanted results are unchanged
- Intended behavior changed: `Yes`, new baseline
- Approval: Solution Designer within the direction; the user was informed in the conversation on 2026-12-30
- Remaining gaps: none

### SR-002: Design

- Classification: `Initial Baseline` of the design
- Validation before the design: the package contract with released programs (P-02, P-04, P-06)
- Classification of the solution: `Medium`, `High`
- Intended behavior changed: `No`
- Next action: hand-off by the rules
