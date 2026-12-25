# Implementation Revision Record — autobyteus-834

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `architecture_reviewer`, `design-review-report.md`, ARCH-REV-005 (Pass) | N/A | `Initial Baseline` | `SR-007`, `ARCH-REV-005` | Implemented; ready for code review |
| IR-002 | `code_reviewer`, `code-review-report.md`, CRR-001 (Fail) | CR-001 to CR-005 | `Local Fix` | `CRR-001`, `SR-007`, `ARCH-REV-005` | Fixed; ready for source review |
| IR-003 | `code_reviewer`, `code-review-report.md`, CRR-002 (Fail) | CR-006 | `Local Fix` | `CRR-002`, `CRR-003`, `SR-007`, `ARCH-REV-005` | CR-006 fixed; CR-008 waits for SR-008 |
| IR-004 | `architecture_reviewer`, `design-review-report.md`, ARCH-REV-006 (SR-008 passed); `code_reviewer`, CRR-003 | CR-008 | `Design Impact` (design revised: SR-008) | `SR-008`, `ARCH-REV-006`, `CRR-003` | CR-008 built; CR-006 and CR-008 ready for source review |
| IR-005 | `architecture_reviewer`, `design-review-report.md`, ARCH-REV-008 (SR-010 passed) | AR-014, AR-015 (AR-016: no code) | `Design Impact` (design revised: SR-010) | `SR-009`, `SR-010`, `ARCH-REV-007`, `ARCH-REV-008`, `CRR-004`, `API-REV-001` | SR-010 built and `origin/personal` merged; ready for source review |
| IR-006 | `architecture_reviewer`, `design-review-report.md`, ARCH-REV-009 (SR-013 passed), after delivery's DR-001 | N1-A, N1-B | `Design Impact` and `Requirement Gap` (design revised: SR-013) | `SR-013`, `ARCH-REV-009`, `CRR-006`, `CRR-007`, `API-REV-002`, `DR-001` | SR-013 built; ready for source review |
| IR-007 | `architecture_reviewer`, `design-review-report.md`, ARCH-REV-010 (SR-015 passed), after API-REV-003 and CRR-010 | CR-012, CR-013 (CR-014: no code) | `Design Impact` (design revised: SR-015) | `SR-014`, `SR-015`, `ARCH-REV-010`, `CRR-008`, `CRR-009`, `CRR-010`, `API-REV-003` | SR-015 built; ready for source review |

## Revision Entries

### IR-001 — Shared File System, first implementation

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, fifth round: pass, asked to implement.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: design steps 1 to 7 implemented and committed in three repositories (two proofs open, see
  the limitations); `Large` / `High` confirmed.
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-005`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first handoff of the implementation.
- Approved behavior or requirement IDs affected: UC-001 to UC-009 (UC-010, 011 passing through); REQ-001 to REQ-011.
- Implementation delta:
  - AutoByteus: extension contract 5 and the channel between own nodes with its carrier process; file shares, starts in a
    share, waiting runs after a restart, files by reference, shared skill links; web bridge, card, dialogs, menu; NFS
    Guide removed; module documents.
  - Extensions: the `shared-file-system` package.
  - File server: the setup tool replaced by the share/door program.
  - Found by running the built parts together in two VMs, and fixed: `ws` was not a production dependency (the carrier
    could not start on an installed node); records were renamed into place before they were on the disk (a power cut
    left the extension broken).
- Changed files or areas: see the handoff's "Key Files Or Areas" and the three branches.
- Local validation and result: IMP-01 to IMP-19 in the handoff; all pass, apart from three reds that are on the base.
- Next recipient or routing: by the handoff rules for `Large` / `High`.
- Remaining limitations or risks: N-1 (macOS questions, signed app) open before any release; N-8 shown with a stand-in
  relay only, not the real network program; macOS never run end to end; AC-022 not yet seen on the page with real agents;
  files by reference not run between two real nodes.

### IR-002 — The five findings of the source review

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md`, first round (Full Review): Fail, Local Fix.
- Triggering finding IDs: CR-001, CR-002, CR-003, CR-004, CR-005
- Classification: `Local Fix`
- Prior authoritative result: IR-001 implemented and committed; CRR-001 failed it.
- Current authoritative result: the five findings fixed and committed (AutoByteus `6f62379da8`, extensions `79820d8`, file
  server `917c3e1`); `Large` / `High` unchanged.
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-005`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this change is recorded: rework after the source review.
- Approved behavior or requirement IDs affected: REQ-004 / AC-009 (CR-001); DEC-834-10 (CR-002); REQ-005 (CR-003);
  REQ-011 / AC-022 (CR-004); the project's design rule on collaborators (CR-005).
- Implementation delta:
  - CR-001, file server `internal/share/operations.go`: a create that names a size on an existing file sets that size and
    nothing else; without a size the content stays. `TestACreateNeverEmptiesAFile` is replaced by two tests of that rule.
  - CR-002, file server `internal/share/{operations,identity,files}.go`: a file with another name stays on the flush list
    after a remove or a rename over it, its handle follows the other name, and a new name of a waiting file waits too.
    `linked_test.go` is new.
  - CR-003, `peer-extension-client.ts`: 401 reads `unreachable`; `docs/modules/extensions.md`.
  - CR-004, `workspace-manager.ts`: the share is asked before the folder is looked at.
  - CR-004, own addition, `run-folder-check.ts`: the error's text is the sentence alone, so the chat does not show the
    class name before it.
  - CR-005: `fileShares` and `extensions` required in the skill materializer, the remote collaboration services, the
    channel receiver, sent and received files; the studio passes its own instances, which fail loudly if used early.
  - `README.md` and `TESTING.md` of the file server, `README.md` of the extensions: the client's limit and what to test
    with real file clients.
- Changed files or areas: the handoff's "Source review findings" table.
- Local validation and result: IMP-20 to IMP-27 in the handoff; all pass, apart from one red on the base (`NAS-86`).
- Next recipient or routing: source review again (`Large` / `High`).
- Remaining limitations or risks: the system's NFS client can keep the old end in one narrow case (older Linux kernel,
  macOS within about 3 s; handoff, "Known Risks"); the sentence "A create never empties a file that is there" in
  `design-spec.md` and the file server's `DESIGN.md` needs the Solution Designer's rewording; the two-VM joined run
  (IMP-16) was not repeated on these commits; the open items of IR-001 stand.

### IR-003 — A save over a read-only file is refused

- Triggering role, report path, and round: `code_reviewer`, `code-review-report.md`, second round (CRR-002): Fail, Local
  Fix; corrected by CRR-003, which adds CR-008 (`Design Impact`, SR-008).
- Triggering finding IDs: CR-006
- Classification: `Local Fix`
- Prior authoritative result: IR-002; CRR-002 resolved CR-001 to CR-005 and failed it on CR-006.
- Current authoritative result: CR-006 fixed and committed (file server `7c37859`, `5a71d94`; extensions `1402bbd`);
  CR-008 not built; `Large` / `High` unchanged.
- Related solution revision IDs: `SR-007`; `SR-008` in architecture review
- Related architecture-review revision IDs: `ARCH-REV-005`
- Related code-review revision IDs: `CRR-002`, `CRR-003`
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this change is recorded: rework after the second source review.
- Approved behavior or requirement IDs affected: REQ-004 / AC-008.
- Implementation delta:
  - File server `internal/share/operations.go`: a create that names a size on an existing file whose owner may not write
    it is refused with `EACCES`; `internal/nfs/server_test.go` has the test.
  - `README.md` of the file server and of the extensions: the append to a read-only file, and what the narrow case does to
    a read-only file. `TESTING.md` of the file server: try a read-only file on real clients.
  - `probes/fix-crr-001/saves.sh`: four read-only save cases and the append; a failed save prints what the file holds.
- Changed files or areas: as above.
- Local validation and result: IMP-28 to IMP-31 in the handoff; CR-006's cases pass on Linux 7.0, 6.8 and macOS.
- Next recipient or routing: source review again, together with CR-008 once SR-008 has passed.
- Remaining limitations or risks: CR-008 is open; the append limit; the open items of IR-001 and IR-002.

### IR-004 — SR-008: a create of a file the client does not know is told to look again

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, ARCH-REV-006 (SR-008
  passed, with its suggestion S-1), for `code_reviewer`'s CR-008 (`code-review-report.md`, CRR-003). The Solution Designer
  confirmed S-1.
- Triggering finding IDs: CR-008 (CR-007 came with SR-008's wording)
- Classification: `Design Impact`, resolved upstream by SR-008; implemented here
- Prior authoritative result: IR-003; CR-006 fixed, CR-008 not built.
- Current authoritative result: CR-008 built and committed (file server `ff25524`, test `d2b23db`; extensions `28cffb6`); `Large` / `High`
  unchanged.
- Related solution revision IDs: `SR-008`
- Related architecture-review revision IDs: `ARCH-REV-006`
- Related code-review revision IDs: `CRR-003`
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this change is recorded: the design changed the rule for creates and the opening of a stream.
- Approved behavior or requirement IDs affected: REQ-004, AC-008, AC-009.
- Implementation delta:
  - File server: the opening line has `system` (`darwin` or `linux`), anything else is refused (`internal/nfs/server.go`).
    `Share.Create` reports a create without a size that found a file with content (`ErrHasContent`); `internal/nfs/again.go`
    answers it once with "stale handle" (Linux) or "exists" (macOS) and remembers it for 10 s under the mount's token and
    `Node.Key()`: file number, birth time and path. Go tests; `README.md` (field; the narrow-case limit removed).
    `DESIGN.md` is the Solution Designer's SR-008 wording, committed here.
  - Extensions: the connecting part sends `system`, the storage part requires it and passes it to the program; tests;
    the narrow-case limit removed from `README.md`.
  - Probes: `carrier-stand-in.mjs` sends `system`; `saves.sh` no longer excuses the narrow case and saves a file made
    again under its name.
  - `docs/design-cases.md`, Cases 63 and 64: the Solution Designer's, committed here as it asked.
- Changed files or areas: as above.
- Local validation and result: IMP-32 to IMP-38 in the handoff (IMP-38: the built parts joined on two VMs again).
- Next recipient or routing: source review of CR-006 and CR-008 together.
- Remaining limitations or risks: a current Linux appends to a read-only file it has not looked at; the open items of
  IR-001 and IR-002.

### IR-005 — SR-010: a Mac asks about a file at each open; the target is merged

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, ARCH-REV-008 (SR-010
  passed, 9.9), with AR-015 to build as the reviewer words it and AR-016 to pass on. SR-010 answers AR-014
  (ARCH-REV-007): an edit on a Mac within 3 s of another computer's save removed that save.
- Triggering finding IDs: AR-014, AR-015; CRR-004's "Integration With The Target".
- Classification: `Design Impact`, resolved upstream by SR-010 (SR-009 accepts three limits); implemented here
- Prior authoritative result: IR-004; passed source review (CRR-004) and API/E2E (API-REV-001).
- Current authoritative result: SR-010 built and committed (file server `b8a0b9b`, extensions `445864b`), target merged
  (AutoByteus `36575baa5d`); `Large` / `High` unchanged.
- Related solution revision IDs: `SR-009`, `SR-010`
- Related architecture-review revision IDs: `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: `CRR-004`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: N/A
- Why this change is recorded: the Mac's mount options and the door's behavior changed; the branch took 125 commits.
- Approved behavior or requirement IDs affected: REQ-004, AC-009, DEC-834-21, QR-002; node access (phone list).
- Implementation delta:
  - File server: the door gives the storage computer's successful answer to GETATTR again for 50 ms on macOS, to the same
    account only (`internal/door/repeated.go`); every call that may change something empties what is kept, and a
    question is remembered only when no change is without an answer (AR-015). `door.New` takes the duration. `DESIGN.md`
    gets the rule, `README.md` the three limits.
  - Extensions: the Mac mount options of SR-010 (`acregmin=0,acregmax=0,…,nonegnamecache`); the limits in `README.md`.
  - AutoByteus: the limits in `file_shares.md`; `origin/personal` `13324d3376` merged (five conflicts; this ticket's
    NAS rows are 99 to 101 and its design cases 65 to 67); `fileShares` on the phone's list; one incoming test given the
    file composition's new input.
- Changed files or areas: as above.
- Local validation and result: IMP-39 to IMP-47 in the handoff. All pass. The first Mac run was paused by this
  computer's idle sleep; its unrecorded parts were run again.
- Next recipient or routing: source review.
- Remaining limitations or risks: AR-016; the built AutoByteus nodes were not joined on two machines again; the items of
  the handoff's "Not run".

### IR-006 — SR-013: Disconnect works after "Don't Allow"; a network drive is refused

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, ARCH-REV-009 (SR-013
  passed, 10). SR-013 answers delivery's two failures with the signed beta (DR-001, `release-deployment-report.md`).
- Triggering finding IDs: N1-A (after "Don't Allow", `umount` is refused and the connection is stuck), N1-B (a folder on
  a network drive fails with no reason).
- Classification: `Design Impact` (N1-A) and `Requirement Gap` (N1-B), resolved upstream by SR-013; implemented here
- Prior authoritative result: IR-005; passed source review (CRR-006) and API/E2E (API-REV-002).
- Current authoritative result: SR-013 built and committed (file server `3842a84`, extensions `b56bb72`); no AutoByteus
  code change; `Large` / `High` unchanged.
- Related solution revision IDs: `SR-013`
- Related architecture-review revision IDs: `ARCH-REV-009`
- Related code-review revision IDs: `CRR-006`, `CRR-007`
- Related API/E2E revision IDs: `API-REV-002`
- Related delivery revision IDs: `DR-001`
- Why this change is recorded: how a mounted folder is taken away changed, and one refusal is new.
- Approved behavior or requirement IDs affected: REQ-001, AC-001, AC-013, DEC-834-25.
- Implementation delta:
  - File server: `Check` refuses `networkDrive` from the mount list (`internal/folder/check.go`), before "no disk at this
    place" and "a whole disk". `README.md` lists it.
  - Extensions: `unmount` falls back to `diskutil unmount force` on a Mac; `release` unmounts a refused connection
    before its stream ends; a look cut off by Disconnect no longer counts as "allowed"; the page's sentence in two
    languages and "Files & Folders"; `README.md`.
- Changed files or areas: as above, with `tests/shared-file-system.test.mjs` and `internal/folder/check_test.go`.
- Local validation and result: IMP-48 to IMP-52 in the handoff. All pass on the designed paths. Delivery's N1-B was
  reproduced with the program before the change and is refused with it (IMP-50); N1-A was not reproduced here (it needs
  macOS's protection on), so the unmount rules are proven by unit tests and a real mount with the refusal stood in.
- Next recipient or routing: source review.
- Remaining limitations or risks: the signed app is untested with the fix; with `umount` refused and the stream ended
  first an unmount takes 5.2 to 5.5 s on a real mount (the designed order for a refused connection avoids it).

### IR-007 — SR-015: on a Mac that refuses the folder, a connection ends with the unmount

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, ARCH-REV-010 (SR-015
  passed, 10, three notes for the build). SR-015 answers API-REV-003 (Fail, the signed app) and CRR-010.
- Triggering finding IDs: CR-012 (the empty folder cannot be removed, so Disconnect does not finish), CR-013 (the next
  mount is refused and the row has no button); CR-014 (a limit of the design, no code).
- Classification: `Design Impact`, resolved upstream by SR-015; implemented here
- Prior authoritative result: IR-006; passed source review (CRR-009) and failed API/E2E (API-REV-003).
- Current authoritative result: SR-015 built and committed (extensions `fc0bbf5`); file server `3842a84` and AutoByteus
  unchanged; `Large` / `High` unchanged.
- Related solution revision IDs: `SR-014`, `SR-015`
- Related architecture-review revision IDs: `ARCH-REV-010`
- Related code-review revision IDs: `CRR-008`, `CRR-009`, `CRR-010`
- Related API/E2E revision IDs: `API-REV-003`
- Related delivery revision IDs: `DR-001`
- Why this change is recorded: when a connection ends, and what a refused mount does, changed.
- Approved behavior or requirement IDs affected: AC-013, AC-014, DEC-834-26, DEC-834-27.
- Implementation delta:
  - `shared-file-system/server/index.mjs`: `drop` forgets the connection once unmounted and only logs a folder that
    stays; takes it up again when neither way unmounts (`takeUp`); `mount` marks a refusal, `keep` says
    `notAllowedHere`, records the connection and tries every 5 s.
  - The same file, a defect of IR-006 found by the joined run: an unmount judged its result by the folder's name, so an
    unmount still running after `stop` took a newer mount for its own, failed, and left its door program running. It now
    looks for the source of the mount it saw.
  - `shared-file-system/ui/page.js`: `Disconnect` beside "Connecting…" for a connection. `README.md`.
- Changed files or areas: as above, with `tests/shared-file-system.test.mjs` (nine new tests, three changed, stand-ins
  that refuse as macOS does).
- Local validation and result: IMP-53 to IMP-55 in the handoff; all pass, with what macOS refuses stood in.
- Next recipient or routing: source review.
- Remaining limitations or risks: the signed app is untested with this build, and Remove has not run in it at all; Turn
  off, Update and Remove take about 5.2 s on a refused Mac; if both ways fail at Turn off a door program stays until
  AutoByteus ends.
