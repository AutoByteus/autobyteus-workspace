# API/E2E Execution Coverage Report — small-reds-725, Round A

## Latest Round (API-REV-002, round 2) — authoritative

- Trigger: IR-002, the Local Fix CR-001 (CRR-001 for F-01). Commit `925d712635` on `0c194c32f8`; the base `cea3d26c5b` has not moved. Only RC-13 in `remote-delegation-two-server.e2e.test.ts` changed.
- Routing: Medium / Low, direct. Output: `/delivery_engineer`. Test-code review: `Not Required — direct low-risk route` (API/E2E changed no test code).
- Base merged since the prior round: `No`.

**Review of CR-001:**
- The counts are back after `alpha.start()`.
- Before each alpha stop, the owner stops the roots a reply must wake:
  - the solo delegator and alpha's Team before the first restart;
  - the Team again before the cold restart.
  Each Stop is the standard terminate, awaited until the entry agent has no process.
- While alpha is stopped, the test asserts that alpha's running-run record holds neither root. Its path (`<data>/restart-resume/running-runs.json`) and fields (`runs[].rootRunId`) match `src/restart-resume/running-run-record.ts:17,24`.
- The record is real and non-empty during the run: alpha's log shows "Running runs after the restart: 7 / 7 / 9 / 18 brought back". So the assertion is not vacuous, and only the reply or the Team link can wake the stopped roots.
- Every other assertion is unchanged. F-01 is resolved: the case proves the reply wake and 247 AC-304's Team-link wake again.

| Case ID | Criteria | Steps | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| API-02 (round 2) | AC-A1 (RC-13) | review of the CR-001 diff against `running-run-record.ts` | Pass | this report | above | — |
| API-03 | AC-A1 | the whole file at load ≤ 20: **reused IMP-CR001-02** (clean build; `test:integration:prepare` done) | Reused (Pass) | `evidence/IMP-CR001-02-remote-delegation-whole.log`, `evidence/CR001-remote-e2e/` | `Tests  61 passed (61)`, `# exit: 0`; `✓ RC-13 … 14421ms`; load 11.35 at start; alpha `Running runs after the restart: … brought back` | It ran on this change (its header lists the one changed test file) and its evidence is clear (reusing-test-results.md: not rerun to confirm). RC-12 also passed (151.9 s) but stays in Round C (DEC-A5) |
| API-R1 | AC-A2, AC-A3, AC-A1b, AC-A4, AC-AZ | round 1's reuse, plus IMP-CR001-03 typecheck | Reused | (handoff) | typecheck at baseline | — |

**Acceptance:**
- AC-A1 (RC-13): Proven, green at normal load. RC-12 is out of the round (Round C).
- AC-A2, AC-A3, AC-A1b, AC-A4, AC-AZ: Proven (reused). AC-A3's product answer: switching works; autobyteus-727's banner is filed.
- New base reds: none.

**Scorecard (final):**

| Category | Score |
| --- | --- |
| requirement proof | 94% |
| boundary directness | 93% (one whole run of the file, at load 11) |
| realism | 95% |
| environment | 93% |
| failure and recovery | 92% |
| user surface | 90% |
| durable regression | 93% |

The average is **92.9%**. No category is below 90%, and every critical criterion is proven. The 95% target is held back by single runs of long, load-sensitive files.

**Latest Authoritative Result: `Pass`.** Next: `/delivery_engineer`. Release only on the founder's word.

---

## Round 1 (API-REV-001) — superseded, kept for the record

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
