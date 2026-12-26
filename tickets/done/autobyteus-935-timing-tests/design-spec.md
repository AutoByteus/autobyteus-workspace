# Design spec — autobyteus-935

## Solution and approval basis

- Solution revision: SR-001. Status: Ready
- Requirements: `requirements-doc.md` SR-001, approved by the Solution Designer within the Task's direction, 2026-12-26
- User approval of the design: Not required. Behavior-defining supplements: none
- Evidence: `investigation-notes.md` (F1 to F12)
- Authorities read (2026-12-26): `references/design-principles.md`; `autobyteus-extensions/DESIGN.md`, `TESTING.md`,
  `RELEASE.md`. `autobyteus-tailscale` has no such files; none is made here (no design rule arises from this change)
- Conflicts with the general principles: none

## Current state

Nine tests read a state at one moment, or after a fixed time, while the program is still on its way to it. Three more places
are real faults in the programs (F1, F7, F11). Each sits in one function whose owner is right; nothing about the structure
causes them.

## Task size and architectural risk

- Task size: **Medium**. Three small program changes (about 10 lines) and six test files in two repositories
- Architectural risk: **Low**. No contract, stored data, limit, API or owner changes. The one lifecycle change, F1, stays
  inside `run()`: the same signal to the same group, sent again until the group is empty, for at most a second, after the
  answer has been given. It cannot reach another program: it stops at the first "no such group", and a group number is not
  given out again while a member lives. Measured on 1500 stops (SD-02); the whole suite passes with it (SD-09, SD-12)
- Escalation: come back to the Solution Designer when a Linux run shows another cause, when a repair needs a changed limit or
  text of a package, or when a test can only pass by checking less

## Change scope

- In scope: UC-001 to UC-004
- Deliberately left alone: `LIMITS` and `FAST`; upper bounds in tests that check a real product limit (2, 4.5 and 5 s);
  `internal/vpnprogram/program.go`; voice-input's `killTree` (FU-001); the pages' tests that wait on their answers already
- **Not changed:** `DESIGN.md`, `TESTING.md`, `RELEASE.md`, README, `catalog.json`, every `extension.json` (no version),
  workflows. No tag, no release. A lesson for a rule file goes to the founder through the Solution Designer's result
- Follow-ups: FU-001

## Use cases and production paths

| UC | Status | Current path | Target path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `npm test` → test acts → reads at once or after N ms → compares | test acts → waits for the state (or releases a step it holds) → compares | — (tests) |
| UC-002 | Changed | stop / turn off / update → `signal` aborts → `run()` kills the group once → answers → `limactl stop --force` | The same; `run()` goes on killing the group in the background until it is empty | DS-001 |
| UC-003 | Changed | Disconnect → `c.abort.abort()` → `release` fails → `takeUp` puts a new `c.abort` → the old `look` ends, asks the **new** signal, sets `denied = false` | The old `look` asks the signal it began with and returns; `denied` stays | DS-002 |
| UC-004 | Changed | program start → watch in the background → `ready` | `ready` → watch | DS-003 |
| UC-005 | Passing through | — | Unchanged | — |

## Design health

- Posture: Bug Fix. Design issue found: No. Root cause: Local Implementation Defect. Refactor needed now: No
- Triggers looked at: duplicated policy (`killGroup` in the Computer Engine and `killTree` in Voice Input): packages are
  self-contained by the repository's design, so no shared helper. Test helpers: each file has its own `until`; no new one
- Deviations: none

## Data contract, persisted data

Not Affected. `connections.json` and the program's lines keep their shape; the README already states the order of `ready`.

## Spines

- **DS-001** (primary, owner `run()` in `computer-engine/server/index.mjs`): `stop -> abort signal -> run(): kill group,
  answer "cancelled" -> stopMachine (limactl stop --force)`. Bounded local, at `run()`: `kill group -> 10 ms -> kill group
  -> … -> no such group: end`, at most 100 rounds
- **DS-002** (bounded local, owner the connection loop in `shared-file-system/server/index.mjs`): `look begins with
  c.abort.signal -> program answers or is cut off -> cut off by that signal: nothing changes; else denied = answer`
- **DS-003** (primary, owner `program.Run` in `internal/program/program.go`): `listen, relay up -> "ready" -> watch ->
  "status" …`. The watch begins with the current state, so nothing is lost by starting it after `ready`

Ownership, dependencies, interfaces and folders: unchanged, no new dependency or file. Overlap check: `denied` has one writer
for a look's answer (`look`), the group's end one owner (`run`).

## Changes

### Programs

1. `computer-engine/server/index.mjs`, `run()` (Modify)

   ```js
   // One signal can miss a program that the command is starting at that moment (macOS): again until nobody is left.
   const killGroup = (rounds = 100) => {
     try {
       process.kill(-child.pid, 'SIGKILL')
     } catch {
       child.kill('SIGKILL')
       return
     }
     if (rounds > 1) setTimeout(killGroup, 10, rounds - 1)
   }
   ```

   The timer is not `unref`'d: a node that is going down still finishes it. The answer does not wait for it.
2. `shared-file-system/server/index.mjs`, `look()` (Modify): `const { signal } = c.abort` first; hand on `signal` and ask
   `signal.aborted` after the wait, as `attempt` and `keep` do.
3. `autobyteus-tailscale`, `internal/program/program.go` (Modify): `channel.Event("ready", …)` before `go network.Watch(…)`,
   with a line that says why (README: `ready` is first).

### Tests (extensions)

| File and test | Change |
| --- | --- |
| `computer-engine`, `:703` | `until` the `sleep` runs, then stop |
| `computer-engine`, new, after `:738` | "a program that one kill of the group misses is ended too": the first group kill reaches only the leader (`process.kill` mocked once); the `sleep` still goes. Fails without change 1 |
| `computer-engine`, `:1243` | No `limactl start` was called (instead of: no call at all); the stamp and the two checks stay |
| `computer-engine`, `sleep` values | Unique for each test process (`41.${process.pid}`, matched to the end of the line), so that a second run on the computer is not seen |
| `private-network-tailscale`, `:207` | Hold the start at its `state` folder (`fs.mkdir` mocked) while the status is read; let it go on after the stop, await it; the 200 ms wait goes. Prove that no program was started after the stop, as today |
| `shared-file-system`, `connected()` | Also wait until the connection is in `connections.json` |
| `shared-file-system`, `:390` | Wait for the refusal **and** the end of `busy` |
| `shared-file-system`, `:791` | After the first stop wait until the disk service has taken the folder; at the end stop the computer and wait until its door is gone |
| `private-network-own-vpn`, `:193` | `settle` waits until every call of the page is answered |
| `voice-input`, `:434` | The scripted server's delay comes from the environment, 100 ms as before; this test sets one it cannot reach for all its starts (cleared in `afterEach`), and at the end waits until no process of its folder is left (`pgrep -f ctx.dir`), which is what "no stale late start" means |

`probes/prototype.patch` holds all of these as tried (whole suite: 261 pass, 0 fail). It is a start, not finished code.

Removal: the fixed waits above. Nothing else is dead in the touched places. Compatibility paths: none.

## Bad shapes

- A longer fixed wait, a retry of the test, `--test-concurrency=1` for all, or `skip` on one system
- In `:1243`, a longer `lifecycleList` limit: the limit is the package's behavior
- Waiting for the kill to be done before `stop` answers: the node gives `stop` 5 s

## Verification

Use what exists: `probes/` for the forced cases, the seeds and the late look. One full run at a time; no load is made on
purpose, and no run waits for a quiet computer.

| AC | Check | Who |
| --- | --- | --- |
| 001, 005, 007 | Each changed test, once with its forced delay and once with the checked behavior broken | Implementation |
| 004, 008 | The new test without and with change 1; two runs of the file at once | Implementation |
| 006 | Go test ×30; CI of the branch on its three systems | Implementation; the CI at delivery's push |
| 003 | 40 seeds on macOS, 20 on Linux | API/E2E |
| 002 | 30 full runs in a row on Linux, newest Node 22 of the runner; 10 on macOS | API/E2E |
| 009 | `git diff --stat` | Code review, delivery |

## Design walk

- UC-002: stop while the start makes a program: answered at once, the child goes in the next round. A group whose members
  end slowly (Linux, waiting to be collected): ends after 100 rounds at the latest. The time limit of a program (no
  cancel): the same `killGroup`. A program that ended by itself: no kill at all, as today
- UC-003: look answered before Disconnect: its signal is not aborted, `denied` is set as today. Cut off, reported early or
  late: nothing changes. A look of the connection taken up again: has the new signal
- UC-004: watch instant or slow: `ready` first. Watch failing at once: `ready` has been written; the program goes on as today
- The walk changed nothing.

## Sequence

Program changes with their tests first, then the test repairs, one commit for each package if that reads well. The two
repositories do not depend on each other: the extension accepts either order of `ready`, and its pinned program stays.

## Risk

- Linux has not been run with the prototype. AC-002 and AC-003 do it.
