# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task, investigation, the user's question | N/A | N/A | Approved | All | Baseline: the server package asks for the level it needs; no new Linux |
| SR-002 | Design | SR-001 approved | N/A | N/A | Ready | All | Two levels, a run check in the release, a sentence of its own for Windows |
| SR-003 | Design | ARCH-REV-001 | AR-001, AR-002, AR-003 | Ready | Ready | UC-004, UC-005; REQ-007, REQ-008 | arm64 leg of the package job on an arm64 runner; check on 1.5.16; two documents added |
| SR-004 | Requirements | The user's answer about a release | N/A | Approved | Approved | UC-008, REQ-009, REQ-010, AC-010, AC-011, DEC-006 | One new beta, proved on the user's PC |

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

### SR-003: Corrections after the first architecture review

- Classification: `Design Impact` (ARCH-REV-001, Fail)
- AR-001, accepted: the package job runs both architectures on x64, so the run check could not start the arm64 package. The arm64 leg gets the `build` job's arm64 runner. The false statement in the notes is corrected; it had been written without reading the job's `runs-on`
- AR-002, accepted: the README section "GitHub Release Automation" and the sentence for a failed check in RELEASE.md are in the inventory
- AR-003, accepted: `checkedOn` is 1.5.16, the first stable level 3 image
- The report's suggestions: the test helper is FU-002. A special message for republishing an older tag with the new workflow is not added: the README already says to use the tag's own workflow, and the step fails with the missing file's name
- Intended behavior changed: `No`; the approval of SR-001 stands
- Classification of the solution: unchanged, `Medium`, `High`
- Next action: second architecture review

### SR-004: One beta release

- Classification: `Refinement`, a scope addition by the user
- Trigger: the user, 2026-12-30, asked whether the ticket gets a beta: "Come on, of course, we need a new beta, very important."
- Intended behavior of the software changed: `No`. The ticket now ends with a published beta and its proof on the user's PC
- Approval: the user, by that answer
- Design and review basis: unchanged. The design (SR-003) and ARCH-REV-002 (Pass) stand; the release follows `RELEASE.md` and adds no code
- Classification of the solution: unchanged, `Medium`, `High`
- Next action: implementation goes on; delivery makes the beta after the merge
