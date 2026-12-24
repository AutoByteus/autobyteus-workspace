# API/E2E Revision Record: autobyteus-834 (Shared File System)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer / `code-review-report.md` / round 1 | SR-008, ARCH-REV-006, IR-004, CRR-004 | N/A | Pass / 94.7% |
| API-REV-002 | Code reviewer / `code-review-report.md` / round 4 | SR-009 to SR-011, IR-005, CRR-006 | Pass / 94.7% | Pass / 94.6% |

## Revision Entries

### API-REV-001 — First validation on real computers

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (source review pass, CRR-004), round 1.
- Triggering finding or case IDs: none; the reviewer listed what the implementation had not tested.
- Related revision IDs: SR-007, SR-008, ARCH-REV-005, ARCH-REV-006, IR-001 to IR-004, CRR-004.
- Why recorded: baseline.
- Coverage decisions or durable test paths changed: no durable test added, changed or removed.
- Cases: R01, R02, R06, R07, R08 reused; R03 to R05, R09, R10, E00 to E16 and E18 to E26 run; E05f and E07h added.
- Commands, environment, fixture, or broader-validation delta: three Linux virtual machines and one macOS virtual
  machine, real Claude and Codex agents, a real network program through its relay, x86-64 builds under emulation.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log,
  `follow-ups.md` (FU-834-05 to 11), `evidence/api-e2e/`.
- Prior result and confidence: N/A.
- Current result and confidence: Pass, 94.7% (95% target not met: no automated test runs against a real mount).
- New or remaining failure IDs: none.
- Recommended owner: none; next is `/code_reviewer` on the reviewed route (no test code to review), then delivery.
- Remaining risks, blocked evidence, or untested scope: only the user can check N-1 (signed app on macOS, blocks
  release), a real x86-64 computer, a real USB disk, his Tailscale account and a slow network; questions Q1 to Q3 for
  the requirements owner (FU-834-09); the phone menu and node-access cases after the merge with the target.

### API-REV-002 — After SR-010 and the merge, on the built product

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (source review pass, CRR-006),
  round 4.
- Triggering finding or case IDs: CR-009 (no test for one half of the door's rule), CR-010 (one doc line); AR-014.
- Related revision IDs: SR-009, SR-010, SR-011, IR-005, CRR-006.
- Why recorded: new result, on changed Mac behaviour and merged code; one durable test added; one requirement restated.
- **Correction of API-REV-001:** it marked AC-009 proven with no case of an edit on a Mac. Such an edit, within about
  3 s of another computer's save, removed that save (AR-014, found by the architecture review). The cases ran lock
  files, saves by name and git, none of them "read, change a line, save" on a Mac shortly after another's save.
- Coverage decisions or durable test paths changed: added `TestAnAnswerAskedBeforeAChangeIsNotRepeated` to the file
  server's `internal/door/repeated_test.go` (`dc633cd`).
- Cases: R11 added; R02, R03, R05, R06, R07, R12 reused (IMP-39 to IMP-45); E00, E01, E03, E08, E09, E20, E21 run
  again; E27 to E33 added. Round-1 cases the change does not reach stand.
- Commands, environment, fixture, or broader-validation delta: new VM clones (two Linux kernels, one macOS); the paired
  phone app; a real Claude agent on the Mac; A/B runs of the old against the new Mac mount options.

#### Prior Failure Resolution

None (API-REV-001 was a pass). AR-014: closed by SR-010, shown by E27 and E32.

- Canonical artifacts and sections updated: coverage investigation ("Round 2"), execution coverage report, test progress
  log, `evidence/api-e2e/R2-*`, `E27*`, `E28*`, `R11*`, `round2-scripts/`.
- Prior result and confidence: Pass, 94.7%.
- Current result and confidence: Pass, 94.6% (95% target not met: no automated test runs against a real mount).
- New or remaining failure IDs: none. QR-002 failed as first written (14.2 to 21.0 s against 5 s); the Solution Designer
  restated it (DEC-834-23, SR-011).
- Recommended owner: none; next is `/code_reviewer` for the added test, then delivery.
- Remaining risks, blocked evidence, or untested scope: only the user can check N-1 (blocks release), a real x86-64
  computer, a real USB disk, his Tailscale account, a slow network and a real phone.
