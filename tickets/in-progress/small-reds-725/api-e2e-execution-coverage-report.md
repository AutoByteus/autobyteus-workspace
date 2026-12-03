# API/E2E Execution Coverage Report — small-reds-725, Round A

## Round

- Investigation: `api-e2e-coverage-investigation.md`; record: `api-e2e-revision-record.md` (`API-REV-001`); progress: `api-e2e-test-progress.md`.
- Round 1; trigger IR-001 (direct, Medium/Low, test code only). Base merged since the prior round: `No` (the implementation's rebase onto `cea3d26c5b` and its meeting-point rerun are recorded in the handoff and reused).
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725/tickets/in-progress/small-reds-725/evidence/` (the implementation's IMP-*; this round's findings cite those files and the source lines).

## Routing Classification

- `Medium` / `Low`, `Direct Low-Risk`. Output: **Fail → `/code_reviewer`** (failure origin).

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| API-R1 | AC-A2, AC-A3, AC-A1b, AC-A4, AC-AZ | IMP-A2-01/02, IMP-A3-01, IMP-A1b-01/02, IMP-A4-01..04, IMP-99-* | Reused | (handoff) | A2 `7 passed`, control both Team cells red; RSM-01..07 Pass; probe 4/4; live-refresh 10/10; unit 1163 files / 9690 tests; typecheck 965 in 296 | still hold after the rebase (meeting point 17/17); 710 touches none of these tests' code |
| API-01 | AC-A3 product answer | read `evidence/A3-runtime-switch-members-out/rsm02-direct-after-switch-live.png`, `RSM-01-after-switch-live.png` | Pass (review) | the screenshots | RSM-02: answer delivered, then the 727 banner with the text left in the composer; RSM-01: no banner | 727 is product and already filed; outside this round |
| API-02 | AC-A1 (RC-13) | review of `remote-delegation-two-server.e2e.test.ts` @ `056f117a23` (hunks at 3392 and 3445) against `src/restart-resume/running-run-restorer.ts:17-26` | **Fail** (F-01) | this report | both counts moved before `alpha.start()`; the comment "'by the Team link alone' holds only when the reply comes first" | see F-01 |
| API-03 | AC-A1 (RC-13 run) | the whole file at load ≤ 20 | Next Round | — | — | waits for F-01's fix (a run now would exercise a version that cannot fail on the wake path); it also needs `build` and `test:integration:prepare` (no `dist` in the worktree) |

## Failure F-01: RC-13 now passes whichever path relaunches the delegator, so it no longer proves the wake it names

- **The cases:**
  - "Restart of the delegating node: each remote run replies; the reply restores its coordinating root on alpha": the solo delegator, `standalone delegator woken … toHaveLength(1)`.
  - 247 AC-304 cold: "the Team link alone restores alpha's Team root and wakes the lead": `the lead woken by the Team link alone`.
- **The race:**
  - Since 638, alpha's boot brings back the runs a person started that were running when it stopped (`running-run-restorer.ts:17-26`; `server-runtime.ts:255`, in the background after listen). The solo delegator and alpha's Team root are such runs.
  - When that relaunch comes before the count taken after `start()`, the reply finds the root running and no new launch follows: 219's "expected [] to have a length of 1".
- **The fix:** it counts before `start()`, so the boot restore's launch counts too. The assertions still hold (exactly one launch; some launch of the lead), but when the boot restore wins, **neither the reply wake nor the Team-link wake runs** and the case passes anyway. A regression in either wake would go unseen whenever the boot restore wins, which is the case the round saw under load. The handoff states the limit itself.
- **Why it matters:** the round's Preserved rule keeps each suite's assertions of current product behavior. 247 AC-304 (a remote reply, or the Team link, restores a stopped root on the delegating node) is still current behavior. REQ-A1 asks to make the slow wait load-safe, not to accept either path.
- **Suggested direction (for the owner):** take the boot-restore race out instead of accepting both outcomes.
  - For example, stop alpha's solo delegator and Team root (their own Stop, or their idle shutdown) before `alpha.stop()`. 638 then skips them: they were not running. Only the reply, or the Team link, can relaunch them, and the counts after `start()` keep their meaning.
  - If 638's restore of running roots should be asserted, give it its own case.
- **Preliminary classification:** `Local Fix` (this round's test change). If the owner judges that the cases must model a restart of running roots, it is a `Design Impact` for the Solution Designer (what RC-13 is meant to prove after 638).

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| AC-A4 | Yes | API-R1 | Proven (reused) |
| AC-A2 | Yes | API-R1 | Proven (reused) |
| AC-A3 | Yes | API-R1, API-01 | Proven (reused); the product answer holds; 727's banner is product, filed |
| AC-A1b | Yes | API-R1 | Proven (reused) |
| AC-A1 (RC-13) | Yes | API-02 | **Not met:** F-01; the run is Next Round |
| AC-AZ | Yes | API-R1 (typecheck) | Proven (reused) |

## Validation Confidence Scorecard (Mandatory)

| Category | Final |
| --- | --- |
| requirement and AC proof | 70% (AC-A1 not met) |
| changed-boundary directness | 85% (the A1 file not run) |
| integration realism | 90% |
| environment fidelity | 92% |
| failure and recovery evidence | 80% (RC-13's restart wake can pass unexercised) |
| user surface | 90% (A3 screenshots read) |
| durable regression quality | 75% (F-01) |

- Overall: 83.1%. Categories below 90%: yes. Target met: no.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Cleanup

- Nothing was built or run by API/E2E this round, so there is nothing to clean up.

## Latest Authoritative Result

- Result: **`Fail`** (F-01). Next: `/code_reviewer`.
- New base reds: none found (REQ-AY).
- Release only on the founder's word.
