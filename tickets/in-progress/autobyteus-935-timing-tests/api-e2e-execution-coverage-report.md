# API/E2E Execution Coverage Report — autobyteus-935

`T` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests/tickets/in-progress/autobyteus-935-timing-tests`,
`E` = `T/evidence`. "ext" = `autobyteus-extensions`, "ts" = `autobyteus-tailscale`.

## Round

- Coverage investigation: `T/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `T/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `T/api-e2e-test-progress.md`
- Round and trigger: 1; implementation_engineer's handoff (IR-001), direct API/E2E route
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  1. The Linux series (in the VM) and the macOS series ran at the same time; on each system still one full run at a
     time. One full run costs about one core (Linux 22 CPU-seconds in 18 s, macOS 47 in 57 s). The host's load stayed
     mostly high (9 to 89 on 10 cores), mostly from other work.
  2. In the VM, API-02, API-09 and API-11 ran beside the Linux series (their processes are not counted by its leftover
     check). Linux runs 17 to 22 took 34 to 68 s in that time (median 23 s) and passed. API-05 and API-06 ran after the series.
  3. The old-code control on small delays (API-04) was stopped after 8 seeds instead of 20: 8 of 8 had failed.
- Evidence folder: `E` (the handoff gives the commit)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-L | ext `7665027a22` (control `ae4dba9`) | Lima VM on this Mac: Ubuntu 24.04.5 **arm64**, kernel 6.8.0-155, 4 CPU, 8 GiB | Node 22.24.0 (newest 22; SHASUMS256 checked) | fresh clones, no mounts |
| ENV-M | ext `7665027a22` (control `ae4dba9`) | macOS 26.7.5 (Darwin 25.6.0) arm64 | Node 22.24.0 | fresh clone, own HOME, system TMPDIR |
| ENV-GL | ts `6a26edb60b` | ENV-L's VM | go1.27.4 linux/arm64 (`go.mod`) | fresh clone |
| ENV-GM | ts `6a26edb60b` | ENV-M's Mac | go1.27.4 darwin/arm64 | fresh clone |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R1 | UC-001; AC-001 | forced delays, macOS | `IMP-01` | | Pass | | | Reused: the one later commit adds a wait to `:738`, covered by IMP-08; repeated on Linux in API-05 |
| API-R2 | UC-001; AC-007, AC-004 | broken behaviours, macOS | `IMP-02`, `IMP-08` | | Pass | | | Reused: same code; repeated on Linux in API-05 |
| API-R3 | UC-003; AC-005 | late look | `IMP-03` | | Pass | | | Reused: `look()` unchanged since; macOS-only behaviour |
| API-R4 | UC-004; AC-006 | Go test ×30, macOS | `IMP-04` | | Pass | | | Reused: ran on the head |
| API-R5 | UC-001; AC-008 | two runs at once, macOS | `IMP-05` | | Pass | | | Reused: ran on the head |
| API-R6 | AC-009 | changed files, tags | `IMP-07` | | Pass | | | Reused: both heads unchanged |
| API-R7 | UC-005 | release job's commands, macOS | `IMP-06` | | Pass | | | Reused: head, Node 22.24.0 |
| API-01 | UC-001, UC-005; AC-002 | whole suite, Linux | `npm test` 30 times in a row, 600 s limit each | ENV-L | Pass | `API-01-linux-full-runs.txt` | 30 lines `exit 0 … pass 262 fail 0 cancelled 0 skipped 0 … left behind 0` | median 23 s |
| API-02 | UC-005; AC-006 | release job's pack step, Linux | `node scripts/pack.mjs <id> --expect-version 1.0.0` ×2, `sha256sum -c` | ENV-L | Pass | `API-02-linux-release-pack.txt` | two `: OK`; `git status after: 0 changed files` | with API-01, the fresh-start build on the runner's OS |
| API-03 | UC-001; AC-003 | whole suite with small delays, Linux | seeds 1–10, 101–110 | ENV-L | Pass | `API-03-linux-small-delays.txt` | 20 lines `exit 0 … fail 0 … left behind 0` | seeds 101+ were not used while the tests were repaired |
| API-04 | UC-001; AC-002, AC-003 | control: old code, Linux | `npm test` ×15, seeds 1–8 on `ae4dba9` | ENV-L | Pass (failures expected, and seen) | `API-04-linux-base-control.txt` | 2 of 15 full runs `exit 1` (runs 7, 8); 8 of 8 seeds `exit 1` | the VM and the probe produce the failures the clean runs are counted against; `notAllowedHere did not happen` fails there by itself (ASM-001) |
| API-05 | UC-001, UC-002; AC-001, AC-007, AC-004 | forced delays and broken code, Linux | `probes/implementation-checks.sh … forced`, `… broken` | ENV-L | Pass | `API-05-linux-forced-and-broken.txt` | every `-base` `exit 1`, every `-change` `exit 0`; 9 broken cases all `exit 1` | each old-code failure is the assertion named for it |
| API-06 | UC-001; AC-008 | two runs at once, Linux | `probes/implementation-two-runs.sh … 5 2` | ENV-L | Pass | `API-06-linux-two-runs.txt` | 10 change runs `exit 0, # tests 87 # pass 87` | the 4 old-code runs also passed here, so this run does not show the old collision; IMP-05's macOS control does |
| API-07 | UC-001, UC-005; AC-002 | whole suite, macOS | `npm test` 10 times in a row | ENV-M | Pass | `API-07-macos-full-runs.txt` | 10 lines `exit 0 … pass 261 fail 0 cancelled 0 skipped 1 … left behind 0` | 49 to 65 s at load 23 to 45 |
| API-08 | UC-001; AC-003 | whole suite with small delays, macOS | seeds 1–20, 101–120 | ENV-M | Pass | `API-08-macos-small-delays.txt` | 40 lines `exit 0 … pass 261 fail 0 cancelled 0 skipped 1 … left behind 0` | 130 to 168 s each at load 9 to 84; seeds 101–120 were not used while the tests were repaired. The one skip is a Linux-only Desktop Control test, run on Linux |
| API-09 | UC-002; REQ-003, AC-004 | the package's real `run()` and `stop`: a stop while the start makes programs | `probes/api-cancel-survivors.py`, 120 rounds on each server part | ENV-M, ENV-L | Pass | `API-09-macos-cancel-survivors.txt`, `API-09-linux-cancel-survivors.txt` | macOS old `rounds_with_a_program_left=73 programs_left=80`, new `=0 programs_left=0`; Linux `0` on both; slowest stop 214 ms | the scripted start makes 40 programs one after another to make the moment frequent: 73 of 120 is not how often a user meets it. The fault is macOS only, as the design says |
| API-10 | UC-002; REQ-003 | a command over its time limit, one kill misses a program | second test of the same probe | ENV-M, ENV-L | Pass | the same two files | old `programs_left=1`, new `programs_left=0`, on both systems | the miss is simulated as in the durable test |
| API-11 | UC-004; AC-006 | ts CI's steps; on Linux the named test ×30 | `go vet`, `gofmt -l`, `go test ./... -count=1`, `-run TestSignInMachinesRelayAndHandOver -count=30` | ENV-GM, ENV-GL | Pass | `API-11-macos-go.txt`, `API-11-linux-go.txt` | `go test ./... exit 0` twice; `named test -count=30 exit 0` | Windows not run |
| API-12 | AC-009 | releases, pushed branches | `gh release list`, `git ls-remote` | ENV-M | Pass | `API-12-no-release.txt` | no release after the ticket began; `remote branches of this ticket: 0` | the newest releases are other tickets' |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 each repaired test passes with its delay | Yes | API-R1, API-05 | Proven | — |
| AC-002 30 full runs on Linux, 10 on macOS, no failure or hang | Yes | API-01, API-07 (control API-04) | Proven | — |
| AC-003 20 small-delay runs on Linux, 40 on macOS | Yes | API-03, API-08 (control API-04) | Proven | — |
| AC-004 a program one kill misses is ended; the new test fails without the change; stop within 5 s | Yes | API-R2, API-05, API-09, API-10 | Proven | — |
| AC-005 a cut-off look reported 50 to 350 ms late | Yes | API-R3 | Proven | — |
| AC-006 `ready` first also with an instant watch | Yes | API-R4, API-11 | Proven | — |
| AC-006 the ts repository's CI green on its three systems | Yes | API-11 (the same steps on macOS and Linux) | Not Proven here | CI starts at the push, which is delivery's; the design assigns it there ("Verification"). Delivery checks the run; Windows has no other evidence |
| AC-007 each changed test still fails on broken behaviour | Yes | API-R2, API-05 | Proven | — |
| AC-008 two `computer-engine` runs at once pass | Yes | API-R5, API-06 | Proven | — |
| AC-009 no rule file, version, catalog, tag or release | Yes | API-R6, API-12 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

Post-repository: after the suite, tests and reused checks (API-R1 to R7, 01, 02, 07, 11). Final: with the delay runs,
controls, Linux broken-code checks and probes (API-03 to 06, 08 to 10, 12).

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 97% | the table above | the ts CI run | delivery's push |
| Changed-boundary execution directness | 90% | 97% | API-09, API-10, API-R3, API-11 | — | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | real processes, real signals | `limactl`, disk tools and the network program are scripts; real Lima not run (the change signals the same process group as before) | a real Lima start stopped on a Mac |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | newest Node 22 on both systems, fresh clones | Linux arm64, the release runner is x86_64; Windows only in ts CI | the release job itself |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 97% | cancel, time limit, leftover counts, hang limit | a time-limit case has no durable test (same function as cancel) | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no rendered surface changed | — | — |
| Durable regression coverage quality and relevance | 95% | 95% | every changed test fails on broken behaviour on both systems | the new test simulates the miss (a real one is a race) | — |

- Overall post-repository confidence: 92%
- Overall final confidence: 96%
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven: `No` — only the ts CI clause of AC-006, which the design gives to delivery's push
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: ts CI (Windows above all) unseen until the push; Linux x86_64 not run; "no failure in
  N runs" shows the known causes are gone, not that no test can ever fail under any load (requirements, non-goals)

## Broader Validation Decision (Mandatory)

- Decision: `Required`, executed
- Execution mode: `Lifecycle` (repeated runs on both systems, small delays, controls) and temporary probes
- Gap it addresses: Linux had not run; repeated runs had not run; the real process fault was proven only on a standalone
  script (SD-02) and by a simulated miss
- Browser validation needed: no; no user interface changed
- Desktop application: not involved; the user's running app was not touched

## Persisted-Data Transition Checks

`Not Affected` (design); no case.

## Compatibility / Legacy Scope Check

- Compatibility introduced, tolerated or observed: `No`
- Durable coverage kept only for compatibility behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Lima (`limactl`), Docker | the package tests' scripts | TESTING.md: never a user's machine or Docker daemon; a real machine is not what the change touches | real Lima's helpers not exercised |
| macOS folder permission, disk tools | the tests' scripts | a real "Don't Allow" needs a system prompt | as designed for AC-005 |
| Tailscale control | the ts tests' in-process test control | as CI does | none for the line order |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Lima VM `lx` and its folder `/private/tmp/ab935lx.VAsd63` | Yes | VM deleted, folder removed | done |
| scratch `/private/tmp/ab935.ofpm3j` (Node, clones, probe copies, logs) | Yes | folder removed | done; no test or probe process alive afterwards |
| `private-network-*` test folders in the system temp folder | partly (other runs make the same) | left in place: the tests never remove them, on the base too (FU-003) | 52 MB |
| `T/probes/api-series.sh`, `api-lanes.sh`, `api-cancel-survivors.py` | Yes | kept with the ticket | — |
| code worktrees | No | only read | unchanged |

## Follow-ups

`T/follow-ups.md`: FU-002 (`npm test` has no time limit, so a fault that leaves a program running hangs instead of
failing) and FU-003 (two test files leave their temporary folders behind). Both pre-existing, neither urgent.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: the CI clause of AC-006 (the ts
  repository's three systems) waits for delivery's push; no user-only part, no accepted risk
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: nothing is pushed. At 12:54 on 2026-12-26 the target branches had not moved (ext `main` `ae4dba9`, ts `main`
  `00d00b5`). Autobyteus-961 also has a worktree on `computer-engine` (implementation handoff, Known Risks).
