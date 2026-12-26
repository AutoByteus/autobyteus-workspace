# Requirements — autobyteus-935: tests that fail now and then in the extensions repository

## Document status

- Status: `Approved`
- Current solution revision: SR-001
- Package identifier: autobyteus-935-timing-tests
- Request: Task autobyteus-935, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a, with its comments of 2026-12-24 and 2026-12-26
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`); the founder's word in the Task: "do the urgent tickets immediately"
- Requirements owner: Solution Designer. Date: 2026-12-26
- Approved by: Solution Designer within the direction, the user informed in the Solution Designer's conversation on 2026-12-26 (SR-001)
- Behavior-defining supplements: none

## Problem and desired outcome

- Problem: `npm test` in `AutoByteus/autobyteus-extensions` fails now and then without a fault in the change under test.
  The release job runs all tests for every extension, so one such failure stops any package or catalog release, and
  hides real failures. One Go test in `AutoByteus/autobyteus-tailscale` does the same to that repository's CI.
- Affected: everyone who changes or releases an extension; for the real faults found, the owner of a Mac that runs
  the Computer Engine or Shared File System.
- Desired outcome: the tests wait for the state they check, and the real faults they showed are fixed.
- Success: the acceptance criteria below, above all repeated full runs without a failure on Linux and macOS.

## Use cases

| UC | Kind | Actor and trigger | Steps → outcome | Errors and refusals | Status | Current behavior (evidence) | Desired behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | An engineer or the release job runs `npm test` | The suite passes when the code is right and fails when it is wrong | A real fault still fails its test | Changed | 3 of 15 full Linux runs failed on `8c817ef` (951, API-53); 7 of 8 runs with small delays failed on `ae4dba9` (investigation, SD jitter) | No failure caused by timing | Supported normal |
| UC-002 | User / system | The owner stops the Computer Engine, turns it off, updates or removes it, or the node stops, while it starts | The start's programs end; the machine is stopped by force; the start answers "stopped while it started" | A program that does not end in time is killed | Changed (fault) | On macOS a program the start is making at that moment can survive (SD-01: 17 of 1500) | Nothing of the cancelled start stays running | Supported normal: the package's own contract (`run`, "the group is killed") |
| UC-003 | User | On a Mac whose user chose "Don't Allow", he presses Disconnect while the folder is being looked at, and the unmount fails | The row stays "not allowed", Disconnect can be pressed again and unmounts before the stream ends | The failed Disconnect is said | Changed (fault) | A look that was cut off can count as "allowed" when its end is reported late (SD-08) | A look that was cut off is no answer, whenever its end is reported | Supported explicit edge: the package's comment and its test state it |
| UC-004 | Contract | The Tailscale extension starts the program | `ready` is the first line, once | — | Changed (fault) | A `status` event can come before `ready` (SD-05); the extension accepts any order, so no user sees it | `ready` first, always (that repository's README, protocol) | Supported normal: documented contract |
| UC-005 | User / system | Every other behavior of the five changed packages' tests | — | — | Passing through | As today | Same as current | — |

### Rejected or unclear scenarios

| Scenario | Validity | Why it is not a use case |
| --- | --- | --- |
| The owner presses Connect for a shared folder and turns the extension off and on within the few milliseconds before the connection is written down; the new start does not know the connection | Contrived | Only the tests do this (they restart at once). Nobody connects and turns off in the same moment. The tests wait for the record instead |
| Turning Shared File System on again while the disk service, slower than the 4.5 s limit, is about to take the folder | Contrived | Two coincidences, and a window of milliseconds between check and command. The test sets the limit to 200 ms |
| Turning Tailscale off before its program is launched | — | Works today; only the test's reading of "Starting…" raced |

## Scope guardrail

- **In scope:** UC-001 to UC-004. In `autobyteus-extensions`: every test the investigation showed to depend on timing
  (AC-001's table), and the two faults. In `autobyteus-tailscale`: the order of `ready`.
- **Out of scope:** the project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`); any package, program or catalog release and any version number (the founder's word: no package
  release without him; the README raises a version when a package is released); new product behavior; other limits
  (`LIMITS`, `FAST`); the tests' upper bounds that check a real product limit (the node's 5 s for `stop`).
- **Non-goals:** proving that no test can ever fail under any load; a faster suite.
- **Preserved:** UC-005; every assertion keeps its meaning. No test is skipped, retried or loosened to pass.
- **Prerequisites:** none.
- **Review authority:** a blocking finding cites a requirement, criterion or use case here. New behavior is a
  `Requirement Gap`; a problem outside this boundary is a follow-up.

## Requirements

| ID | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | A test waits for the state it checks, or holds the program at the state it wants to check. It never relies on a fixed time or on which of two things comes first | UC-001 | Prototype, SD-06, 07, 09, 11, 12 |
| REQ-002 | A test's check of running programs sees only its own programs, also when the same suite runs twice on one computer | UC-001 | SD-12: 9 of 10 runs in pairs failed; 0 of 10 with own values |
| REQ-003 | When the Computer Engine cancels or times out a program, no program of its group stays running | UC-002 | SD-02: 0 of 1500 left |
| REQ-004 | A look at a shared folder that was cut off never changes whether the folder counts as refused | UC-003 | SD-08: 0 of 30 |
| REQ-005 | The Tailscale program writes `ready` before any other event | UC-004 | SD-05 |

## Acceptance criteria

| ID | REQ | Expected outcome | How to prove it |
| --- | --- | --- | --- |
| AC-001 | 001 | Each test below passes also with the delay that made it fail | The table under this one; each delay forced once before and after |
| AC-002 | 001 | 30 full runs of `npm test` in a row on Linux with the newest Node 22, and 10 on macOS, without a failure or a hang | Linux VM (the API/E2E engineer's recipe). On the old base 3 of 15 failed, so 30 clean runs by luck are about 1 in 800 |
| AC-003 | 001 | 40 runs with small random delays on macOS and 20 on Linux without a failure or a hang | `probes/jitter.mjs` of this ticket, seeds noted |
| AC-004 | 003 | A child that one kill of the group misses is ended too, on a cancelled start; the new test fails without the server change. Stop still answers within the node's 5 s | New test; the existing bounds |
| AC-005 | 004 | With a cut-off look reported 50 to 350 ms late, the second Disconnect still unmounts before the stream ends; fails without the server change | `probes/late-look.mjs`, before and after; the existing test of the scenario stays |
| AC-006 | 005 | `ready` is the first line also when the watch is instant; the repository's CI is green on its three systems | `go test ./internal/program -run TestSignInMachinesRelayAndHandOver -count=30`; CI on the branch |
| AC-007 | 001 | Each changed test still fails when the behavior it checks is broken | One mutation per changed test, noted in the implementation handoff |
| AC-008 | 002 | Two runs of `tests/computer-engine.test.mjs` at the same time both pass | Run it |
| AC-009 | — | No `DESIGN.md`, `TESTING.md` or `RELEASE.md`, no `extension.json` version, `catalog.json` entry, tag or release changed | `git diff`, `gh release list` |

### The tests of AC-001 (lines on `ae4dba9`)

| Test | What it assumed | Found by |
| --- | --- | --- |
| `computer-engine:703` a stop during a start cancels it | the `sleep` already runs when the start's call was noted | Task (27, FU-004, FU-008) |
| `computer-engine:738` lifecycle stop during a start | one kill of the group ends all: the real fault, UC-002 | Task (29) |
| `computer-engine:1243` stop at the second host check | `limactl list` answers within the package's own 400 ms | Task (54) |
| `private-network-tailscale:207` a stop during start | status is read before the program is launched | Task (FU-007) |
| `shared-file-system:390` a disk macOS refuses | the sharing is over when the refusal shows | Task (FU-008) |
| `shared-file-system:698`, `:779`, and `:682` and every other test that uses `connected()` and then restarts | the connection is written down when the row says "connected" | Task (FU-008); `:682` by the small-delay run |
| `shared-file-system:698` once more | the real fault, UC-003 | small-delay run |
| `shared-file-system:791` a disk service still at work | the disk service has taken the folder when `stop()` returns; the last door is gone at the end (else the run hangs) | small-delay run |
| `private-network-own-vpn:193` the page | the answers are there after 20 ms | small-delay run |
| `voice-input:434` stop aborts start before listening | the stop, and later the choice of the endpoint, come within the server's 100 ms | small-delay run |
| `autobyteus-tailscale`, `TestSignInMachinesRelayAndHandOver` | nothing wrong with the test: UC-004 | Task (FU-006) |

## Quality, data, contracts

- Reliability: AC-002, AC-003. Time: the suite's running time stays about the same (no longer fixed waits).
- Persisted data: not affected. External contracts: extension contract unchanged; the Tailscale program's protocol
  is unchanged and now kept. UI: `N/A — not applicable`.

## Decisions

| ID | Question | Reasoning | Decision | Owner / status |
| --- | --- | --- | --- | --- |
| DEC-001 | Only the named tests, or also those of the same kind? | The outcome wanted is that no chance failure stops a release. A run with small delays found four more in minutes; leaving them brings the same Task back | Include them; nothing beyond this kind | Solution Designer / Decided |
| DEC-002 | Fix the two small product faults, though users would hardly meet them? | The Task asks for it ("a real fault in the product, if one turns up, is fixed"); each is a few lines in its owner, and the tests that show them cannot be made honest without it | Fix them | Solution Designer / Decided |
| DEC-003 | Raise package versions, release? | The founder keeps releases; the README raises a version as the release's first step. Nothing here is urgent for users | No version, no release. The faults go out with each package's next release (result to the PM) | Solution Designer / Decided |
| DEC-004 | Add the small-delay run to the repository and its rule to `TESTING.md`? | It would help the next change, but the Task does not ask for it, and the project rule files change only with the founder's own yes | No. It stays this ticket's own check | Solution Designer / Decided |

## Assumptions

- ASM-001: the natural Linux failures of `:698` and `:779` have the cause proven here on macOS (same error, same
  timing). AC-002 on Linux settles it.

## Readiness

Use cases, scope, criteria and decisions complete; no decision needs the user. Ready for design: Yes.
