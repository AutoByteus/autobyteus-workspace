# Architecture Review Revision Record — autobyteus-27 Computer Engine on Linux hosts

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: SD handoff (SR-005), revised to SR-006 during the round | SR-004, SR-005, SR-006 | N/A | Fail (Design Impact) | 9.8; Design Walk 8 | AR27-001, AR27-002 |

## Revision Entries

### ARCH-REV-001 — Initial review of the Linux engine build (SR-006)

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md`
- Review round and trigger: round 1. The Solution Designer handed off SR-005, then sent SR-006 (808's planned C-2 `mountPoint` owned by core; one package version) during the round. The round reviewed the design spec at `113fd2e16f`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md`; N/A.
- Relevant solution revision IDs: SR-004, SR-005, SR-006.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail` (Design Impact).
- Baseline established:
  - behavior basis confirmed: UC-001…UC-006 against the package @ `ac4ed3d` and core @ `a8d348cd22`;
  - module graph built with the TypeScript parser: the part is a leaf, and no edges are added;
  - SR-006 settles the folder's place in the VM with one owner (core's `vmPathOf`);
  - the computer images are verified multi-arch (amd64 included).

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR27-001 (Medium, Design Walk): no step designed for a missing `ssh` client or a QEMU older than 6.2 (REQ-002, AC-006, UC-002);
  - AR27-002 (Low, Owner-To-File Mapping): the live-suite inventory leaves the CEL-03 macOS probes and the Linux R-F folder location unclear.
- Material classification changes: none (Medium / High kept).
- Score change and the findings behind it: baseline. Category 11 is 8 (AR27-001); category 9 is 9.5 (AR27-002).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - 808's C-2 is final only after the founder approves 808's DEC-004 and 808's review;
  - DEC-006 (arm64);
  - the residual risks listed in the report.
