# API/E2E Revision Record: autobyteus-834 (Shared File System)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer / `code-review-report.md` / round 1 | SR-008, ARCH-REV-006, IR-004, CRR-004 | N/A | Pass / 94.7% |
| API-REV-002 | Code reviewer / `code-review-report.md` / round 4 | SR-009 to SR-011, IR-005, CRR-006 | Pass / 94.7% | Pass / 94.6% |
| API-REV-003 | Code reviewer / `code-review-report.md` / IR-006 review | SR-013, SR-014, IR-006, CRR-009 | Pass / 94.6% | **Fail** / 72.6% |
| API-REV-004 | Code reviewer / `code-review-report.md` / round 7 (IR-007) | SR-015, IR-007, CRR-010, CRR-011 | Fail / 72.6% | Pass / 95.6% |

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

### API-REV-003 — SR-013 with the signed app and macOS's protection on

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (source review pass, CRR-009), on
  IR-006.
- Triggering finding or case IDs: delivery's N1-A and N1-B (`release-deployment-report.md`, step 2).
- Related revision IDs: SR-012 to SR-014, IR-006, CRR-007 to CRR-009, DEC-834-25, DEC-834-26.
- Why recorded: new result on changed behaviour; the main path had never run against the real refusal.
- Coverage decisions or durable test paths changed: none added, changed or removed.
- Cases: R13, R14 reused (IMP-49, IMP-48); R15, E34 to E45 run; E35b and E36b added during the run to repeat the two
  main failures from a fresh refusal. Round-1 and round-2 cases the change does not reach stand.
- Commands, environment, fixture, or broader-validation delta: the published signed and notarized `1.5.21-beta.5` in a
  macOS 26.6.2 virtual machine with System Integrity Protection and Gatekeeper on; two Linux virtual machines with the
  released node package; real Samba, NFS and SSHFS drives; a test extension list signed with a throwaway key.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| Delivery N1-A: after "Don't Allow", Disconnect fails and the connection is stuck | (delivery, to SR-013) | **Not resolved**: the folder now goes away, Disconnect still fails, one step later (`rmdir` refused) | E35, E35b, E38, E39 (F-01) |
| Delivery N1-B: a folder on a network drive cannot be shared and the page does not say why | (delivery, to SR-013) | Resolved | E44, E45, R14 |

- Canonical artifacts and sections updated: coverage investigation ("Round 3"), execution coverage report, test progress
  log, `evidence/api-e2e/R3-*`, `round3-scripts/`.
- Prior result and confidence: Pass, 94.6%.
- Current result and confidence: **Fail**, 72.6%.
- New or remaining failure IDs: F-01 (Disconnect and Dismiss fail while refused), F-02 (after Turn off then on, or a kill,
  the page says the storage computer cannot be reached), F-03 (Turn off and Remove 5.1 to 5.3 s).
- Recommended owner: `Design Impact`, Solution Designer, after failure-origin review by `/code_reviewer`.
- Remaining risks, blocked evidence, or untested scope: macOS's question for a real external disk (DEC-834-25); why macOS
  refuses the unmount in some sessions and not in others is not known; a link into a network drive while the app is
  refused; a real NAS; a real x86-64 computer, his Tailscale account, a slow network and a real phone. The macOS virtual
  machine `e834-n` is kept stopped for the re-check.
- Correction of my own earlier progress note in this round: the refused mounts after Turn on lift by themselves (40 s and
  37 s in the two Turn off → on runs); they are not permanent there.

### API-REV-004 — SR-015: a refused Mac's connection ends with the unmount

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (source review pass, CRR-011), on
  IR-007.
- Triggering finding or case IDs: F-01 to F-03 of API-REV-003 (CR-012 to CR-014).
- Related revision IDs: SR-015, ARCH-REV-010, IR-007, CRR-010, CRR-011, DEC-834-27.
- Why recorded: new result on the fix; the fixed build had never run with macOS's protection on.
- Coverage decisions or durable test paths changed: none added, changed or removed.
- Cases: R16, R17 reused (IMP-54, IMP-48); R18, E35 to E39, E41, E42, E43, E47, E48, E50 run; E44, E45 reused from
  round 3; E49 dropped at its reality check. Round-1 and round-2 cases the change does not reach stand.
- Commands, environment, fixture, or broader-validation delta: as API-REV-003, with extensions `fc0bbf5`; a second kind
  of unreachable storage computer (accepts, never answers) for E48.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| F-01: Disconnect and Dismiss fail while macOS refuses the folder | Design Impact | Resolved | E35, E35b, E38, E39, E41 |
| F-02: after Turn off → on, or a kill, "Not reachable" | Design Impact | Resolved: "Not allowed by macOS", with its button | E36, E36b, E39 |
| F-03: Turn off and Remove 5.1 to 5.3 s | Design Impact | Resolved by the changed limit ("about 5 s", DEC-834-27): 5.31, 5.28, 5.10 s | E36, E36b, E37 |

- Canonical artifacts and sections updated: coverage investigation ("Round 4"), execution coverage report, test progress
  log, `evidence/api-e2e/R4-*`, `round4-scripts/`.
- Prior result and confidence: **Fail**, 72.6%.
- Current result and confidence: Pass, 95.6%.
- New or remaining failure IDs: none.
- Recommended owner: none; delivery goes on at step 3 of REQ-012.
- Remaining risks, blocked evidence, or untested scope: both ways to unmount failing (stand-in only); macOS holding a
  mount over 30 s (not seen); pressing Disconnect during "Connecting…" (lasted under 1 s here); a newer mount beside a
  slow old unmount did not arise on the real system (stand-in and IMP-53); Update while refused; macOS's question for a
  real external disk (DEC-834-25); a real NAS; Intel Macs and x86-64 Linux in this round.
