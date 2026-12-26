# Investigation notes — autobyteus-935

## Meta

- Package: autobyteus-935-timing-tests. Task autobyteus-935, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a
- Reporting worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests`, branch
  `codex/autobyteus-935-timing-tests`, base `origin/personal` `a7fef927d4`; finalization target `personal`
- Code, extensions: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-timing-tests`, same branch
  name, base `origin/main` `ae4dba9`; target `main`
- Code, Tailscale program: `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-tailscale`, same
  branch name, base `main` `00d00b5`; target `main`
- Solution revision: SR-001. Status: complete
- Authorities read (2026-12-26): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`,
  `reality-check.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; extensions `DESIGN.md`, `TESTING.md`,
  `RELEASE.md`, README "Releasing" and "Tests". The Tailscale program's repository has a README only

## Request

The Task's text and three comments: find the cause first; fix the stop if it leaves processes behind; make the tests wait for
what they check. Named: Computer Engine tests 27, 29, 54; FU-007 `private-network-tailscale:207`; FU-008
`shared-file-system:390, :698, :779`; FU-006 `TestSignInMachinesRelayAndHandOver`. "Do the urgent tickets immediately"; no
package release without the founder's word.

## Findings

Lines are those of `ae4dba9` and `00d00b5`. "Forced" means: the suspected delay was put in, and the test failed with the
message that had been recorded.

| # | Test | Cause | Kind | Established |
| --- | --- | --- | --- | --- |
| F1 | `computer-engine:738` (29) | `run()` in `computer-engine/server/index.mjs:269` kills the process group once. On macOS a child that the program is making at that moment can miss the signal and lives on with parent 1. Real users: a `limactl start` cancelled while it makes a helper. Lima's host agent has a group of its own and is ended by `limactl stop --force` (read in Lima v2.3.1, `start.go`, `stop.go`), so little can be left behind | **Product fault** | Measured: 17 of 1500 (SD-01); killed until empty 0 of 1500, 77 needed a second kill, longest 13 ms (SD-02) |
| F2 | `computer-engine:703` (27) | The fake `limactl` notes its call before it runs `sleep`; the test looks for `sleep` at once | Test | Forced (SD-03) |
| F3 | `computer-engine:1243` (54) | `limactl list` has 400 ms (`LIMITS.lifecycleList`); slower counts as "running" by design, so `stop --force` is right. The test demanded no `limactl` call at all | Test | Forced (SD-03) |
| F4 | `private-network-tailscale:207` | `start` makes its folder, then launches. The test reads "Starting…" while racing that, and then waits a fixed 200 ms | Test | Forced (SD-03) |
| F5 | `shared-file-system:390` | `shareFailure` is set a moment before `busy` ends; the test reads both at the first | Test | Forced (SD-03) |
| F6 | `shared-file-system:698, :779`, also `:682` | The row says "connected" before the connection is in `connections.json`. The test restarts the computer at once, the new part reads the old file and the row stays `available` | Test | Forced (SD-04). A slow `look` was my first guess; forcing it did not fail the tests, so it was wrong |
| F7 | `shared-file-system:698`, "neither way takes away" | `look()` in `shared-file-system/server/index.mjs:757` asks `c.abort.signal` after its wait. A failed Disconnect has put a new `c.abort` there, so a look that was cut off counts as "allowed" and the next Disconnect ends the stream first | **Product fault** | Forced: fails when the end is reported 225 to 350 ms late; 0 of 30 with the repair (SD-08) |
| F8 | `shared-file-system:791` "a disk service still at work" | The test puts `stop()`'s limit at 200 ms and turns on again; the scripted disk service may not have taken the folder yet. And it ends with a door running while the file's cleanup deletes the tools: the run then hangs | Test | Seen with small delays, seed 14, and traced (SD-06, SD-07) |
| F9 | `private-network-own-vpn:193` | The page's answers are awaited for a fixed 20 ms | Test | Seen with small delays, 4 of 8 seeds |
| F10 | `voice-input:434` | The scripted server listens after 100 ms. The test wants to stop before that; and its second start brings the server up properly when choosing the endpoint takes longer than that | Test | Seen with small delays, seeds 12 and 11; repaired: 0 of 40, and a server left behind fails the test (SD-11) |
| F11 | `TestSignInMachinesRelayAndHandOver` | `internal/program/program.go:79`: the watch starts in the background before `ready` is written, so `status` can be first. The README's protocol says `ready` "once, first". The extension accepts any order | **Program fault**, unseen by users | Forced (SD-05); with `ready` first 20 of 20, and 2 of 2 with 300 ms between (SD-10) |
| F12 | `computer-engine`, `running()` | `pgrep -f 'sleep 41.25'` looks at the whole computer, so two runs of the suite at once see each other's `sleep` | Test | Reproduced: 9 of 10 runs in pairs failed; with a value for each process 0 of 10 (SD-12) |

Read and left: `internal/vpnprogram/program.go:101` has the same order as F11, but its first event waits for a ticker of at
least 1 s. `voice-input` `killTree` signals its group once like F1: follow-up FU-001.

## Runs

| Evidence (`evidence/`) | What | Result |
| --- | --- | --- |
| — | Unchanged on this Mac: Computer Engine stop tests ×6, the three Shared File System tests ×12, the Go test ×15 | All pass: the failures do not come by themselves here |
| SD-01, SD-02 | `probes/group-kill-escape.mjs`, `group-kill-until-empty.mjs` | F1 |
| SD-03, SD-04 | `probes/forced-delays.patch`, `forced-delay-connection-record.patch` | F2 to F6 |
| SD-05, SD-10 | The Go test, before and after | F11 |
| — | `probes/jitter.mjs`: small random delays on file operations and program ends, whole suite, seeds 1 to 8, unchanged code | 7 of 8 runs failed (own-vpn 4, tailscale:207 4, sfs:390 3, engine:703 2, sfs:779 1, sfs:682 1) |
| SD-06, SD-07 | Prototypes on the way, seeds 1 to 24 | Failures led to F7, F8, F10 |
| SD-08 | `probes/late-look.mjs` | F7 |
| SD-09 | The prototype, whole suite, seeds 1 to 16 (stopped there) | 15 passed; seed 11 failed in the voice test, whose repair was not enough yet |
| SD-11 | The voice test's second repair, its file, seeds 1 to 40; one mutation | 0 of 40 failed; the mutation fails |
| SD-12 | Two runs of `computer-engine.test.mjs` at once, before and after; then the whole suite without delays on the final `probes/prototype.patch` | F12; 261 pass, 0 fail, 1 skipped |

- Earlier, on Linux (Tasks 951 and 957, on `8c817ef`): 3 of 15 full runs failed, in four of these kinds. I did not run Linux.
- Temporary changes in the Go clone (a sleep; the swapped lines) are removed; both code worktrees are clean at their base.
- Known, not measured: on Linux a signal to a group and `fork` exclude each other, so F1 is a macOS case.

## Persisted data

None affected. `connections.json` keeps its shape and its writer.

## Supplements

| Path | Owner | Purpose |
| --- | --- | --- |
| `probes/prototype.patch` | Solution Designer | The extensions change as tried; a start for implementation, not finished code |
| `probes/jitter.mjs`, `late-look.mjs`, `forced-*.patch`, `group-kill-*.mjs` | Solution Designer | Checks for AC-001, 003, 005 |
| `evidence/SD-01` to `SD-12` | Solution Designer | Records of the runs above |
| `follow-ups.md` | Team | FU-001 |

## Open risk

- The Linux failures of F6 are proven by the same message on macOS, not on Linux. AC-002 on Linux closes this.
