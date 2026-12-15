# Implementation revision record · autobyteus-111

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture review round 1, Task 98 Round 16 | None | Initial Baseline | SR-001/002, ARCH-REV-001 | Test-only change, ready for independent source review |

## IR-001 — Leave the old ctime tick and check each ETag field

- Trigger: [architecture pass](design-review-report.md) on the [approved design](design-spec.md), no findings. Prior result: N/A. CRR, API-REV and DR: N/A. Small / Low confirmed; DEC-004 applies.
- Current authority: code at `db7ec490f2` and [implementation handoff](implementation-handoff.md).
- UC-001/003, REQ-001: in `autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts`, restore a whole-second mtime until the in-place change time differs (3 s bound and assertion). Keep replacement and all old assertions.
- UC-002, REQ-002: same file, new isolated Fastify case with the actual sender, one stat field changed per comparison.
- UC-004, REQ-003: no production change. SD-01 (43/100 stale responses) and FU-001 → autobyteus-113 remain visible. No same-tick guarantee.
- Validation: IMP-01 reproduces, IMP-02–04 exercise both filesystems and an unprivileged user, IMP-05 catches omitted fields and the missing wait, IMP-06 folder, IMP-07a–e suite comparison and architecture controls. See handoff for gate results, limitations and remaining validation.
