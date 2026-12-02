# API/E2E Test Review Report — autobyteus-661 slice T-2 (the AutoByteus Network program)

## Review Meta

- Review Round: 1
- Trigger: API/E2E API-REV-004 Pass (93%). Durable test changes in `AutoByteus/autobyteus-network` commit 4d0d80b (local, **not pushed**; origin at 290a655).
- Context: `code-review-report-t2.md` (CRR-008 Pass), design DS-2/DS-6/DS-7, `pairing-contract.md` §1, the program's README (interface contract)
- Current Code Review Revision ID: `CRR-011`
- Coverage investigation / execution report / revision record: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md` (API-REV-004)
- Project testing guideline(s) applied: `TESTING.md` (test-owned state, no real network services). The Go repository follows the same rules: testcontrol, DERP and STUN on 127.0.0.1, temporary folders.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

`probes/api-e2e-t2/*` (the whole-system probe, whose durable home is T-5) and the evidence are execution artifacts; they are not reviewed as durable tests.

| Durable Test Path | Change | Scenario / Requirement | Responsibility |
| --- | --- | --- | --- |
| `cmd/autobyteus-network/main_test.go` | Added | The program as its server part runs it; README "Privacy" | The process: flags and exit codes, environment keys ignored, key never in output, stdout JSON lines only, stops on stdin close and SIGTERM, restart rejoins, release build has no log uploader |
| `internal/program/program_test.go` | Updated | Role action `machines` (`online`) | testcontrol `AllOnline`; the peer must be online |

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario names | Pass | `TestFlagsAndExitCodes`, `TestReleaseBuildHasNoLogUpload`, `TestTheProcessAgainstTheTestNetwork`; the header says what only the process shows |
| Assertions prove requirements | Pass | Exit 2 with nothing on stdout and the reason on stderr; exit 1 when the state folder cannot be made. With a key in the environment: `notJoined` and **0 machines registered** at the control. The key is absent from stdout and the `--verbose` log. Every stdout line is JSON and the first is `ready`. Exit 0 on stdin close and on SIGTERM. A restart is `joined` again. No logtail uploader symbol, with a sanity check that the symbol table was read (`tsnet.(*Server).Start`). |
| Helpers and reuse | Pass | One build per run (`sync.Once`), a small JSON-lines process driver, testcontrol as in `program_test` |
| Isolation and determinism | Pass | Temporary folders; local control, DERP and STUN; the built binary removed in `TestMain`. One fixed 5 s wait proves an absence (no registration from the environment key); there is no event to wait for, so it is acceptable. |
| Coherence | Pass | 330 lines, one surface (the process) |
| No stale tests | Pass | The outdated "testcontrol does not report Online" comment is replaced; `Online` is now asserted |
| Coverage agrees with evidence | Pass | Three mutations caught (environment keys taken, tag missing, symbol check alone); passes natively and with `GOARCH=amd64`; vets for Windows and Linux |
| Established scenarios, real triggers | Pass | The binary is driven over stdin and stdout with the README's flags, as T-5's server part will |

## Findings

None.

Notes:
- The log-upload check reads the binary the test builds with the README flags, not the release workflow's artifact. It guards the tag's effect at the pinned tsnet version, which is the regression that matters on an update. A future rename of logtail's methods would turn it silent; the `tsnet.Start` sanity check keeps symbol-table reading honest.
- O-1 (API/E2E): the README says the caller line carries the caller's private IPv4, but a connection to an `fd7a:…` address carries IPv6. This is wording only: delivery's documentation sync, or implementation with T-5.

## Follow-ups

- None added.

## Round 2 (CRR-011): API/E2E rerun of the change after review (API-REV-005)

- Trigger: API-REV-005 Pass (93%) of autobyteus-network 417ddfa (IR-006, CRR-010).
- Durable test changes this round: **none**.
  - The program repository is unchanged beyond the reviewed e3192a4 and 417ddfa.
  - The 661 docs commit d45868679b touches only `tickets/` (reports, evidence, probes).
  - The probe additions (the harness's `/rename`, case R-08) are evidence, not durable tests.
- Result: `Not Applicable`, passed quickly.
- Noted: O-5, from API/E2E. A peer whose DNS name is outside the tailnet's suffix but which is not a shared-in machine would read as `sharedBy` its owner; Mullvad exit nodes may be like this (unverified). It changes nothing visible, because Found lists only machines that answer as AutoByteus nodes. For PoC 2a.

## Latest Authoritative Result

- Result: `Not Applicable` (round 2: no durable test changed); round 1: `Pass`
- Changed durable test paths reviewed: round 1, `cmd/autobyteus-network/main_test.go` and `internal/program/program_test.go` (4d0d80b); round 2, none
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - autobyteus-network is pushed through 417ddfa; 4d0d80b is now on origin under it.
  - Nothing on main, no tag, no release (founder's word).
