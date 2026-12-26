# API/E2E Coverage Investigation — autobyteus-935

`T` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests/tickets/in-progress/autobyteus-935-timing-tests`,
"ext" = `autobyteus-extensions`, "ts" = `autobyteus-tailscale`.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (SR-001)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md`
- Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts: `T/probes/`, `T/evidence/SD-*`, `T/follow-ups.md`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable` (Medium, Low: no independent review)
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable` (direct route)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `T/api-e2e-revision-record.md` (created after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: implementation_engineer's handoff (IR-001), direct API/E2E route
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

Code under test: ext `7665027a22` (base `ae4dba9`), ts `6a26edb60b` (base `00d00b5`). Nothing pushed.

## Current Requirement And Design Basis

`npm test` in ext must not fail or hang from timing (AC-001 to AC-003, AC-008), each changed test must still fail on a
broken behaviour (AC-007), and three small program faults are repaired: a cancelled or timed-out command of the Computer
Engine leaves no program of its group (REQ-003, AC-004), a cut-off look at a shared folder is no answer however late it is
reported (AC-005), and the Tailscale program writes `ready` first (AC-006). No rule file, version, catalog, tag or release
changes (AC-009).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-005.
- Real-use scenarios added from investigating the implemented behavior: a command of the Computer Engine that runs over
  its time limit (API-10; REQ-003 names it, no implementation check covers it).
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected as contrived (not tested): connect-then-turn-off within milliseconds before the record
  is written; turning Shared File System on again while a slow disk service is about to take the folder.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 the suite passes when the code is right | Changed | F2–F6, F8–F10, F12 | Repeated full runs on Linux and macOS, plain and with small delays; broken-behaviour proof on the release job's OS |
| UC-002 nothing of a cancelled start stays running | Changed | F1, SD-01/02 | The package's real `run()` under a real cancel, not only the mocked miss |
| UC-003 a cut-off look is no answer | Changed | F7, SD-08 | IMP-03 (macOS-only behaviour) |
| UC-004 `ready` first | Changed | F11, SD-05 | Go test on macOS (IMP-04) and Linux |
| UC-005 everything else | Passing through | — | The full suite; the release job's commands |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `look()`'s aborted check | existing sfs test, late-look probe | none material | — |
| API / transport / contract | Yes | ts program's line order (documented protocol) | Go test through the program's stdout | CI's three systems (at push) | Lifecycle (Linux VM) |
| Frontend component / state | No | only one page's test | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | `run()` in `computer-engine/server/index.mjs`: repeated group kill | new durable test with a mocked `process.kill` | the real miss (macOS fork race) through the real `run()`; Linux | Lifecycle probe, macOS and Linux |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | scripted `limactl`, disk tools, network program as before | — | real Lima is not involved in the change | — |
| Test suite (the ticket's main subject) | Yes | five files in ext `tests/` | implementation's forced delays and mutations (macOS) | **Linux not run at all**; repeated runs not done | Repeated runs, Linux VM and macOS |

## Project Execution Discovery

- Assigned task worktrees: ext `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-timing-tests`;
  ts `.../autobyteus-935-tailscale`; documents in the superrepo worktree (above). Code worktrees are only read; runs use
  fresh clones.
- Project type and runtime stack: ext is Node 22 ES modules, Node's test runner, no dependencies; ts is Go 1.27.4.
- Testing guideline: ext `TESTING.md` (read). ts: `None found` (README and `.github/workflows/ci.yml`).
- Conflicting instructions: the API/E2E skill asks for a `TESTING.md` where a project has none; this ticket's approved
  scope excludes every rule file (requirements Scope Guardrail, AC-009, DEC-004: rule files change only with the founder's
  yes) and the investigation notes decided none is made for ts. None is created.
- Changed build-input paths: ext TESTING.md "Fresh-start build" lists packages, tests, scripts, `package.json`, the release
  workflow. Changed: two packages and five tests. Cases: IMP-06 (macOS) and API-06 (Linux, the runner's OS).
- Required environment variables or secrets: `N/A` (scripted programs only; no provider key, no vault).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| ext `TESTING.md` | project testing guideline | `npm test`; no install; release build in a clean checkout with the newest Node 22 from nodejs.org (SHASUMS256 checked); never substitute a user's machine or Docker daemon for a scripted program; a macOS run does not cover Linux |
| ext `.github/workflows/release-extension.yml` | the release job | ubuntu-latest, `node-version: 22`, `npm test`, `node scripts/pack.mjs <id> --expect-version <v>` |
| ts `.github/workflows/ci.yml` | ts CI | ubuntu-24.04, macos-15, windows-2022: `go vet ./...`, `gofmt -l .` (not Windows), `go test ./... -count=1 -timeout 20m` |
| superrepo `TESTING.md` "Machine load"; founder's rule (global memory) | load | one heavy run at a time; record the load; never wait for it |
| design-spec "Verification" | this ticket | one full run at a time; no load made on purpose |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Linux VM (mine, throwaway) | a new `/private/tmp/ab935lx.*` | Lima release tarball (SHA256SUMS checked), `limactl start` with Ubuntu 24.04 arm64, 4 CPU, 8 GiB, no mounts, no port forwards | own HOME and LIMA_HOME inside the folder | `limactl list` Running; `uname -r` | `limactl delete -f`, remove the folder |
| Node 22.24.0 (newest 22 today) | scratch folders | nodejs.org tarballs, checked against SHASUMS256.txt, darwin-arm64 and linux-arm64 | the Mac's own `node` (22.23.1) is not used | `node -v` | remove |
| Go 1.27.4 | in the VM; the Mac's Homebrew go 1.27.4 | go.dev tarball, checksum from go.dev | version from `go.mod` | `go version` | with the VM |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| scripted `limactl`, `docker`, disk tools, network program | the tests' own | temp folders only; no user data, no Docker daemon | removed by the tests; leftovers are counted and removed |
| small-delay seeds | `T/probes/jitter.mjs` | no CPU load is made | seeds noted in evidence |

## Persisted Data Transition Coverage Basis

`Not Affected` (design-spec "Data contract"): `connections.json` and the program's lines keep their shape. No case.

## Independent Group Pick

`N/A — no test catalog`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Criteria | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| ext `tests/computer-engine.test.mjs` (3 changed tests, 1 new, `sleeping()`) | a stop cancels a start and nothing of its group stays; a stop at the second host check ends the fresh boot | AC-001, 004, 007, 008 | Still Valid. `:1243` now asserts "no `limactl start`" instead of "no call but list": the dropped call is `stop --force`, which the package makes by design when `limactl list` is slow (F3) | diff, F3, IMP-01/02 | run |
| ext `tests/shared-file-system.test.mjs` | `connected()` also waits for the record; refusal with `busy` over; disk service took the folder; last door gone | AC-001, 005, 007 | Still Valid | diff, IMP-01/02 | run |
| ext `tests/private-network-tailscale.test.mjs` "a stop during start" | off after a stop during a start; a later start without the socket rejects | AC-001, 007 | Still Valid: the assertions are those of the base, the fixed wait replaced by a held start | diff, IMP-01/02 | run |
| ext `tests/private-network-own-vpn.test.mjs` page | waits for every answer of the page's calls | AC-001, 007 | Still Valid | diff | run |
| ext `tests/voice-input.test.mjs` "stop aborts start before listening" | no server is left listening late | AC-001, 007 | Still Valid | diff | run |
| ext other test files | unchanged behavior | UC-005 | Still Valid | — | run in every full run |
| ts `internal/program` `TestSignInMachinesRelayAndHandOver` | `ready` first | AC-006 | Still Valid (unchanged) | F11 | run |

## Planned Cases

Narrowest first. Heavy runs one at a time.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-R1 | UC-001; AC-001 | UC-001, as written | changed tests, macOS | Reused | IMP-01 | ext `a5235791ac`; the only later commit adds one wait to `:738`, which IMP-08 covers; base and change of each delay shown |
| API-R2 | UC-001; AC-007, AC-004 | UC-001, as written | changed tests against broken code | Reused | IMP-02, IMP-08 | same commits; each mutation fails with its line |
| API-R3 | UC-003; AC-005 | UC-003, as written | `look()` | Reused | IMP-03 | server part unchanged since; unrepaired fails, repaired passes at ten delays; macOS-only behaviour |
| API-R4 | UC-004; AC-006 | UC-004, as written | ts program, macOS | Reused | IMP-04 | ts `6a26edb60b` is the head; 30 runs |
| API-R5 | UC-001; AC-008 | UC-001, as written | two runs at once, macOS | Reused | IMP-05 | ran on the head `7665027a22` |
| API-R6 | AC-009 | No user sequence | scope | Reused | IMP-07 | both heads unchanged |
| API-R7 | UC-005 | No user sequence | release job's commands, macOS | Reused | IMP-06 | head, Node 22.24.0, fresh clone |
| API-01 | UC-001; AC-002 | UC-001, as written | ext, Linux | Existing Test | fresh clone of the head in the VM, `npm test` ×30 in a row, each with a 600 s limit, leftover processes counted after each | — |
| API-02 | UC-001; AC-006 | No user sequence | release job's pack step, Linux | Existing Test | `node scripts/pack.mjs <id> --expect-version <v>` for the two changed packages, `sha256sum -c` | with API-01 this is the fresh-start build on the runner's OS |
| API-03 | UC-001; AC-003 | UC-001, as written | ext, Linux | Temporary Probe | `JITTER_SEED=1..10,101..110 NODE_OPTIONS=--import jitter.mjs node --test "tests/*.test.mjs"` | the ticket's own check (DEC-004: not added to the repository). Seeds 101+ were not used while the tests were repaired |
| API-04 | UC-001; AC-002, AC-003 | No user sequence | control: base `ae4dba9`, Linux | Temporary Probe | `npm test` ×15 and the same 20 seeds | a measurement: shows this VM and probe produce the failures the clean runs are counted against |
| API-05 | UC-001, UC-002; AC-001, AC-007, AC-004 | UC-001, as written | changed tests under forced delays and against broken code, Linux | Temporary Probe | `probes/implementation-checks.sh <clone> <work> forced` and `broken` | the checks rest on `pgrep` and process groups, proven on macOS only |
| API-06 | UC-001; AC-008 | UC-001, as written | two `computer-engine` runs at once, Linux | Existing Test | 5 pairs on the head, 2 pairs on the base | AC-008 names no system; `pgrep -f` with `$` differs |
| API-07 | UC-001; AC-002 | UC-001, as written | ext, macOS | Existing Test | fresh clone, Node 22.24.0, `npm test` ×10 in a row | — |
| API-08 | UC-001; AC-003 | UC-001, as written | ext, macOS | Temporary Probe | seeds 1..20, 101..120 | as API-03 |
| API-09 | UC-002; REQ-003, AC-004 | Passed | the package's real `run()` and `stop`, macOS and Linux | Temporary Probe | many rounds: start, the scripted `limactl start` making children one after another, lifecycle `stop` at a varied moment; count survivors; base and head | a rate, not an assertion; the durable test covers the logic with a simulated miss |
| API-10 | UC-002; REQ-003 ("times out") | Passed | time limit of a command, `run()` | Temporary Probe | a `limactl list` over its 400 ms limit with a child, the first group kill reaching the leader only; base and head | both paths call the one `killGroup`, which the durable test covers; a time-limit test would add a timing test to this suite |
| API-11 | UC-004; AC-006 | UC-004, as written | ts, Linux and macOS | Existing Test | CI's steps (`go vet`, `gofmt -l`, `go test ./... -count=1`); on Linux also the named test ×30 | CI runs only at the push; Windows stays for CI |
| API-12 | AC-009 | No user sequence | releases and remote branches | Temporary Probe | `gh release list`, `git ls-remote` for both repositories | AC-009 names `gh release list`, which IMP-07 did not run |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-09 | The Computer Engine is starting its machine; the owner turns it off (or updates it, or the node stops); `limactl start` is just then making a helper program | The owner, who changes his mind while the start takes minutes, or the node when it stops | One: the stop lands in the moment a program is being made | Scripts a `limactl start` that makes children one after another, to make the moment frequent; real `limactl` makes a few over its start. SD-01 measured 17 of 1500 for one child. The stop itself is the package's real `stop` | Passed | — |
| API-10 | At a lifecycle stop `limactl list` takes longer than its 400 ms; the package ends it while it has a child | By itself on a busy Mac at a stop | Two (slow listing; a child being made), but REQ-003 names the combination ("cancels or times out") | Scripts a `list` with a child that runs long; a mocked `process.kill` gives the miss, as the durable test does | Passed | — |

## Durable Coverage To Add

None. API-09 is a rate over many rounds and API-10 shares its code with the durable test (see Planned Cases).

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Order: VM and tools; Linux runs (API-01 to 06, 11); then macOS runs (API-07, 08, 09, 10, 11).
- Evidence: one line for each run (exit, counts, duration, leftover processes, load); full logs of failures.
- Owned: the VM, the scratch folders, processes these runs start. Nothing of the user's is stopped or changed.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| ts CI on its three systems (part of AC-006) | starts at the push, which is delivery's (design "Verification") | Low: two lines in another order | No | delivery checks the CI run after the push |
| Linux x86_64 (the runner's CPU) | this Mac runs arm64 Linux | Low: no code or test of the change depends on the CPU | No | the release job itself runs x86_64 |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: URGENT ticket: the required runs first, then hand on.
