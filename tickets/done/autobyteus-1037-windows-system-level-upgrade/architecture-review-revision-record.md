# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1, handoff of SR-002 | SR-001, SR-002 | N/A | `Fail` | 9.6; Design Walk 7 | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2, SR-003 | SR-003 | `Fail` | `Pass` | 10.0 (rounded); Design Walk 9.5 | AR-001 to AR-003 resolved; AR-004 new |

## Revision Entries

### ARCH-REV-001 — Level 3 holds; the release check can't run for arm64

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 1, handoff of SR-002 by the Solution Designer
- Triggering role, report path, and finding IDs: `solution_designer`, [handoff.md](handoff.md), none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What baseline was established: nothing in the current server needs level 4 (code comparison, and 1.5.22-beta.9 started on the unchanged 1.5.16 image). The two levels, the contract, owners and spines hold. The release check stands in a job that runs arm64 on an x64 machine

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (`High`), AR-002 (`Low`), AR-003 (`Low`)
- Material classification changes: none, `Medium` / `High`
- Score change and the findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a need that a server start doesn't show; named in the design

### ARCH-REV-002 — The check runs on each architecture's own machine

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 2, SR-003 (commit `3d3c52fc2f`)
- Triggering role, report path, and finding IDs: `solution_designer`, [handoff.md](handoff.md), AR-001 to AR-003
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed: all lines of SR-003 were read as a diff against round 1; the target branch had no new commits

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, `High` | Resolved | SR-003 | Design: the paragraph below the spines, the workflow and test rows, the walk. The notes' false row is corrected. Runner values equal the `build` job's (`release-server-docker.yml:193-196`) |
| AR-002 | Open, `Low` | Resolved | SR-003 | The README row names all three sections; the RELEASE.md row has the sentence (its wording: AR-004) |
| AR-003 | Open, `Low` | Resolved | SR-003 | `checkedOn` is 1.5.16; Docker Hub gives the same digest for the tag, with amd64 and arm64; the starter's `cli.mjs` and `update-status.mjs` are equal in v1.5.16 and today |

- New or remaining finding IDs: AR-004 (`Low`)
- Material classification changes: none, `Medium` / `High`
- Score change and the findings behind it: category 11 from 7 to 9.5 (AR-001 resolved, AR-004 new); categories 2 and 9 from 9.5 to 10 (AR-003, AR-002)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: a need that a server start doesn't show; x64 on 1.5.16 until the build-only run
