# Architecture Review Revision Record — autobyteus-27 Computer Engine on Linux hosts

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: SD handoff (SR-005), revised to SR-006 during the round | SR-004, SR-005, SR-006 | N/A | Fail (Design Impact) | 9.8; Design Walk 8 | AR27-001, AR27-002 |
| ARCH-REV-002 | Round 2: SR-007 | SR-007 | Fail | Pass | 10; all 10 | AR27-001, AR27-002 (resolved) |
| ARCH-REV-003 | Round 3: SR-008 (file-size deviation) | SR-008 | Pass | Pass | 10.0; Owner-To-File Mapping 9.5 | AR27-003 (new, Low) |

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

### ARCH-REV-002 — SR-007 resolves AR27-001 and AR27-002

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md`
- Review round and trigger: round 2. SR-007 from the Solution Designer, branch head `db1d1895da`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` § The host check's steps and the live-suite table; AR27-001, AR27-002.
- Relevant solution revision IDs: SR-007.
- Prior authoritative decision: `Fail` (ARCH-REV-001).
- Current authoritative decision: `Pass`.
- What changed:
  - the host check's full step table (`HOST_STEPS`) with six exact texts;
  - the live suite inventoried line by line, split between 808 and this ticket.

  The behavior basis is unchanged. The module graph from ARCH-REV-001 still applies: the base did not change, and no edge was added.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001 | Open (Medium) | Resolved | SR-007 | § The host check's steps sets the facts, the family rule, the packages with `ssh`, the too-old text with the found version, and the joining rule. I derived examples 1–6 from the rules, plus the combinations they leave out (too-old QEMU with `ssh` missing; `other` with KVM denied). There is one administrator line at most. Test 3 asserts the texts. |
| AR27-002 | Open (Low) | Resolved | SR-007 | The line-by-line table splits 808's layout lines from this ticket's Linux values. Each cited line matches `computer-engine-live.e2e.test.ts` at `a8d348cd22`. The R-F folder is created with `mkdtemp` under `os.tmpdir()`, with no personal path. `test-engine-host.mjs` is split. |

- New or remaining finding IDs: none.
- Material classification changes: none (Medium / High).
- Score change and the findings behind it:
  - category 11 rises from 8 to 10 (AR27-001 resolved);
  - category 9 rises from 9.5 to 10 (AR27-002 resolved);
  - overall rises from 9.8 to 10.
- Recommended recipient: Implementation Engineer. The Solution Designer gets the informational notification.
- Remaining risks or uncertainty: the residual risks in the report (808's final C-2, DEC-006, R-L4, the status budget, AC-007's drive case).

### ARCH-REV-003 — SR-008: the part's file-size deviation

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md`
- Review round and trigger: round 3. SR-008 (commit `76e7ef5492`), after implementation raised a Design Impact: `server/index.mjs` will grow to about 600–620 non-empty lines, above the 500-line rule.
- Triggering role, report path, and finding IDs: implementation via the Solution Designer; design-spec § Task Design Health (deliberate deviations), § Folder Boundary Check; N/A.
- Relevant solution revision IDs: SR-008.
- Prior authoritative decision: `Pass` (ARCH-REV-002).
- Current authoritative decision: `Pass`, with one `Low` finding.
- What changed: a recorded deviation from Principle 15 and the 500-line rule. I accept it because the reason holds:
  - the package layout fixes the server part to one `server/index.mjs` (`extensions.md:59`);
  - `packageFiles` ships only that file (`extension-package.mjs:39-42`);
  - the rejected split would add a pack-time build step and ship the same file;
  - the module stays one owner in fixed, headed sections.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001 | Resolved | Resolved | SR-007 | unchanged in SR-008 |
| AR27-002 | Resolved | Resolved | SR-007 | unchanged in SR-008 |

- New or remaining finding IDs: AR27-003 (Low, category 9). The deviation cites contract §4 for "one self-contained ES module"; the text is in §2.
- Material classification changes: none (Medium / High).
- Score change and the findings behind it: category 9 drops from 10 to 9.5 (AR27-003). The overall average stays 10.0 at one decimal (9.95).
- Recommended recipient: Solution Designer (confirmation; AR27-003 to fix in passing). Implementation continues: the code shape is unchanged.
- Remaining risks or uncertainty: as in ARCH-REV-002.
