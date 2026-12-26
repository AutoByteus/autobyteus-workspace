# Implementation Handoff — autobyteus-935

## Upstream Artifact Package

Ticket folder `T` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests/tickets/in-progress/autobyteus-935-timing-tests`

- Upstream review applicability: no independent architecture review (Medium, Low), by the handoff rules
- Requirements doc `T/requirements-doc.md`; investigation notes `T/investigation-notes.md`; solution revision record
  `T/solution-revision-record.md`; design spec `T/design-spec.md`; handoff `T/handoff-solution-design.md`
- Supplements: `T/probes/` (`prototype.patch`, `jitter.mjs`, `late-look.mjs`, forced-delay patches), `T/evidence/SD-*`,
  `T/follow-ups.md`
- Design review report, architecture review revision record: `N/A — not applicable`
- Triggering rework: `N/A`

## Current Implementation Summary

The design's three repairs and its test repairs are in place, and each changed test is shown to fail when the behavior
it checks is broken.

| Repository | Worktree | Branch | Base → head |
| --- | --- | --- | --- |
| autobyteus-extensions | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-timing-tests` | `codex/autobyteus-935-timing-tests` | `ae4dba9` → `7665027a22` (6 commits) |
| autobyteus-tailscale | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-tailscale` | same | `00d00b5` → `6a26edb60b` (1 commit) |
| superrepo (ticket documents only) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests` | same | documents |

Nothing is pushed.

- Implementation cycle: `Initial`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review, code-review, API/E2E, delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

Differences from the design and `prototype.patch`, all in tests but the last:

- `computer-engine`, the lifecycle stop during a start (`:738`): it now also waits until its `sleep` runs before it
  stops. Without that, a late `sleep` let the test pass with a stop that killed nothing (IMP-08). The design's table did
  not list this.
- `computer-engine`: the marked `sleep` values go through two small helpers, `seconds()` and `sleeping()`.
- `private-network-tailscale`: the test waits until the start is really held before it reads the status.
- `private-network-own-vpn`: the page's wait ends after 5 s with a message, so an unanswered call cannot hang the suite.
- `voice-input`: the test first sees its server process (so the last check cannot pass on a search that finds nothing),
  and searches for the folder's name, not its path: `pgrep` reads a pattern, and a macOS temporary path can hold `+`.
- `shared-file-system`, `look()`: one comment line on why it asks the signal it began with.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification reference: `design-spec.md`, "Task size and architectural risk"
- Classification: `Confirmed`
- Evidence: two program repairs inside `run()` and `look()`, one line order in the Go program; no contract, stored data,
  limit, API or owner changed; `git diff --name-only` in IMP-07
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None` on macOS. Linux has not been run.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The suite passes when the code is right and fails when it is wrong | five files in `tests/` | IMP-01, IMP-02, IMP-06, IMP-08; repeated runs are API/E2E's |
| UC-002 | Nothing of a cancelled start stays running | `computer-engine/server/index.mjs`, `run()`: `killGroup` repeats every 10 ms until the group is empty, at most 100 times; the answer does not wait. The time limit of a command goes the same way | New test; fails without the change (IMP-02) |
| UC-003 | A cut-off look is no answer, however late | `shared-file-system/server/index.mjs`, `look()` keeps the signal it began with | IMP-03 |
| UC-004 | `ready` first, once | `autobyteus-tailscale`, `internal/program/program.go`: `ready` written before `go network.Watch` | IMP-04 |
| UC-005 | Every other behavior unchanged | — | 261 pass, 0 fail, 1 skipped (IMP-06) |

- Changes stayed within the Scope Guardrail: `Yes`

## Key Files Or Areas

The two server parts and five test files above; `internal/program/program.go`.

## Important Assumptions

- ASM-001 of the requirements stands: the Linux failures of the record tests have the cause shown on macOS. Not checked
  here.

## Known Risks

- **Linux is not run** with these repairs. The parts that can behave differently there: `run()`'s repeated group kill,
  and the tests' `pgrep -f` searches (`sleep 41.<pid>$`, the voice test's folder name).
- The Tailscale repository's CI (three systems, part of AC-006) starts at the push, which is delivery's. Only macOS ran.
- A stopped start of the Tailscale extension still launches the program and ends it at once. The test proves that none
  is left running (`design-spec.md` words it as "no program was started after the stop").
- When a fault leaves a program running, `npm test` can hang instead of failing (seen in two broken-behaviour runs,
  stopped by the 60 s limit I set). `npm test` sets no limit, on the base as well.
- Ticket autobyteus-961 has a worktree on `computer-engine` too; `origin/main` was still `ae4dba9` at 10:50.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Bug Fix
- Reviewed root-cause classification: Local Implementation Defect
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- Routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the replaced fixed waits are gone)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied: `Yes`
- Deviations from a design principle: one. The two server parts were far over 500 non-empty lines before the change
  (783 and 1424) and each grew by 2. The repository's `DESIGN.md` keeps a package's server part in one module (the node
  reloads only `index.mjs`), so there is no other file for these lines, and they belong inside `run()` and `look()`.
- Size-pressure guardrails: `Yes`, with the deviation above
- Notes: —

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design-spec.md, "Data contract, persisted data")
- Implementation follows it: `Yes`. `connections.json` and the program's lines keep their shape.

## Environment Or Dependency Notes

- No dependency added. The Mac's `node` is 22.23.1; the newest Node 22, which the release job takes, was 22.24.0 on
  2026-12-26 and was used for IMP-06.

## Test Impact Plan

`N/A — no test catalog` (neither repository has one). Plan, written before the first code change, updated for `:738`:

| Test | Decision | AC | Forced delay (before and after) | Broken behavior (mutation) |
| --- | --- | --- | --- | --- |
| `computer-engine`: a stop during a start cancels it | Needs Update | 001, 007, 008 | `sleep` starts 0.2 s after the call is noted | the stop kills no group |
| `computer-engine`: the lifecycle stop during a start | Needs Update | 001, 007, 008 | `sleep` starts 0.2 s late (IMP-08) | the stop kills no group |
| `computer-engine`: a program one kill misses | Add | 004 | group kill reaches the leader only | without the server change |
| `computer-engine`: Linux lifecycle stop at the second host check | Needs Update | 001, 007 | `limactl list` takes 0.5 s | the stop at the second check is ignored |
| `private-network-tailscale`: a stop during start | Needs Update | 001, 007 | the read after the start's takes 60 ms | a stopped start keeps its program |
| `shared-file-system`: `connected()` and its users | Needs Update | 001, 007 | the record is written 300 ms late (`:682` alone: 2 s) | the record is never written |
| `shared-file-system`: a disk macOS refuses | Needs Update | 001, 007 | the file program ends 200 ms late | a refused share is kept |
| `shared-file-system`: neither way takes away | Still Valid (server change) | 005 | a cut-off look reported 50 to 350 ms late | without the server change |
| `shared-file-system`: a disk service still at work | Needs Update | 001, 007 | the disk service takes the folder late | an unmount takes any mount at the name |
| `private-network-own-vpn`: the page | Needs Update | 001, 007 | the page's answers come after 40 ms | the page stops asking |
| `voice-input`: stop aborts start before listening | Needs Update | 001, 007 | 200 ms before the endpoint is chosen | a cut-off start leaves its server |
| `autobyteus-tailscale`: `TestSignInMachinesRelayAndHandOver` | Still Valid (program change) | 006 | 300 ms between watch and `ready` | the old order, with the delay |

- Selected to run: IMP-01 to IMP-08

## Checks Run

All on macOS 25.6.0 arm64. `E` = `T/evidence`. "ext" = autobyteus-extensions, "ts" = autobyteus-tailscale.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `probes/implementation-checks.sh … forced` | ext `a5235791ac` vs `ae4dba9` | Node 22.23.1 | the changed tests (not `:738`) | AC-001 | Pass | `E/IMP-01-forced-delays.txt` | every `-base` `exit 1`, every `-change` `exit 0` |
| IMP-02 | `… broken` | ext `a5235791ac` | Node 22.23.1 | the changed tests (not `:738`), both server parts | AC-004, AC-007 | Pass | `E/IMP-02-broken-behaviour.txt` | 9 cases, all `exit 1`; `engine-one-kill-without-repair` … `# pass 0 # fail 1` |
| IMP-03 | `… look` | ext `a5235791ac` | Node 22.23.1 | `look()`, the neither-way test | AC-005 | Pass | `E/IMP-03-late-look.txt` | unrepaired `3 of 3 failed` at 225, 250, 300 ms; repaired `0 of 3` at all ten |
| IMP-04 | `probes/implementation-go-checks.sh` | ts `6a26edb60b` | go1.27.4 | `internal/program`, `cmd/autobyteus-tailscale` | AC-006 | Pass (CI not run) | `E/IMP-04-go.txt` | `-count=30` … `ok … 364.836s`; old order `--- FAIL` ×3; `vet ok` |
| IMP-05 | `probes/implementation-two-runs.sh … 5 0` (control: `5 2`) | ext `7665027a22`; control `ae4dba9` | Node 22.23.1 | `tests/computer-engine.test.mjs` | AC-008 | Pass | `E/IMP-05-two-runs-at-once.txt` | 10 of 10 `exit 0, # tests 87 # pass 87`; base 3 of 4 `exit 1` |
| IMP-06 | fresh clone: `npm test`, `node scripts/pack.mjs` for the two changed packages | ext `7665027a22` | Node 22.24.0, `env -i` | the whole suite, both packages | UC-005 | Pass | `E/IMP-06-release-job-build.txt` | `# pass 261`, `# fail 0`, `# skipped 1`; two `OK` checksums |
| IMP-07 | diff, `gitleaks`, tags, `git fetch` | ext `7665027a22`, ts `6a26edb60b` | git 2.50.1 | the whole change | AC-009 | Pass | `E/IMP-07-scope.txt` | `0 changed` for rule files, versions, catalog, workflows; `no leaks found` |
| IMP-08 | `probes/implementation-lifecycle-stop.sh` | ext `a5235791ac` vs `7665027a22` | Node 22.23.1 | the lifecycle stop test | AC-001, AC-007 | Pass | `E/IMP-08-lifecycle-stop-wait.txt` | `late-sleep-kills-nothing-without-wait: exit 0` (the gap), `-with-wait: exit 1` |

IMP-01 to IMP-03 stand for `7665027a22`: the one commit after them adds one line to the `:738` test.

- Base merged this round: `No`
- Not run, and why (left to API/E2E or delivery): Linux (AC-002, AC-003); 30 full runs in a row on Linux and 10 on
  macOS (AC-002); 40 and 20 small-delay seeds (AC-003); the Tailscale repository's CI (AC-006, at the push)

## Frontend Rendered-Result Check

Not Applicable: no page or other rendered surface changed (one page's test only).

## Downstream Coverage Hints / Suggested Scenarios

- Linux is where the proof is still missing: full runs and small-delay runs with Node 22.24.0. Reason: the release job
  runs `npm test` there, and the earlier natural failures were seen there.
- On Linux, after a cancelled start no process of its group is left, and the run does not slow down from the repeated
  kill (the new test and the two stop tests). Reason: an owner stops the Computer Engine while it starts.
- The scripts in `T/probes/implementation-*` rerun any case; `implementation-checks.sh … forced <case>` runs one.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-002 and AC-003 in full; a Linux run of the changed tests; AC-006's CI once the branch is pushed.
