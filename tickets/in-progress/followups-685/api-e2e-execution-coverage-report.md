# API/E2E Execution Coverage Report — Round A

## Round

- Coverage investigation: `tickets/in-progress/followups-685/api-e2e-coverage-investigation.md` (summarized below).
- API/E2E revision record and current revision ID: `tickets/in-progress/followups-685/api-e2e-revision-record.md`, `API-REV-A1`
- Test progress log: `tickets/in-progress/followups-685/api-e2e-test-progress.md`
- Round and trigger: Round A, round 1; IR-A1 (head `5b0a723b0d`, test commit `2d3a437925`), direct from implementation.
- Prior round reviewed: none.
- Deviations from the plan:
  - A copy of the scripted CLI under `/tmp` made every AGY call fail (two runs: `delegate_task` never completed).
  - The same copy beside the original in `tests/fixtures/` ran normally, so the failure was the copy's location, not the
    branch. The copy was a temporary untracked file, removed after each run; the tracked fixture was never edited.
  - My first RC run used a wrong receipt variable and was stopped after a minute; its orphaned load sampler was stopped too.
- Evidence folder: `tickets/in-progress/followups-685/evidence/api-e2e/`
- Isolation: every run under `env -i` with an allowlist (PATH, a fresh HOME, TMPDIR, USER and the gate variables). The two
  server files' own guard refuses `~/.autobyteus`.
- Shared worktree: the implementer's Round B run (`tests/e2e/projects/ad-hoc-task-delegation`) was running in this
  worktree at the same time; I left it alone.

## Coverage Investigation (Round A)

| Item | Change under test | How I check it independently |
| --- | --- | --- |
| A-1 (REQ-A1) | `languageDetector.spec.ts`: the Monaco import's hook gets 120 s | run under the machine's load and at a lower load |
| A-2 (REQ-A2) | RC-50: no spacing (ties forced); the expected order computed from the product's rule in the test (newest `createdAt`, then message ID), not by calling the product | read the oracle; the RC file's receipt counts the ties |
| A-3 (REQ-A3) | RC-35 sets up its own run; RC-31 records its run early; RC-37 names its precondition; RC-12 wakes the coordinator and asserts its premise | the whole RC file once, with the load sampled |
| A-4 (REQ-A4) | PRS-01 waits for the `assistant` `CALLED:` trace | PRS without and with 677's 600 ms CLI delay (my own copy of the edit); the base's test file with the same delay |
| AC-A5 | no product code | the diff from the base |

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not required` by policy

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `5b0a723b0d` (the worktree's server `dist/` built at 06:12, after the base; Round A changes no product code) | macOS arm64, Node 22 | vitest; the two-server files with the scripted AGY CLI (`RUN_AGY_FAILURE_E2E=1`) | `env -i`, HOME fresh; the machine's own load (no burners) |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-A1 | web spec | `vitest --run utils/highlighting/__tests__/languageDetector.spec.ts` at 07:55 (load 222/322/341) and 08:14 (load 54/52/122) | ENV-1 | Pass | `API-001-a1/*` | `Tests 38 passed (38)` both; durations 9.7 s and 3.7 s | at 07:55 the import finished inside 10 s (warm cache), so my runs do not themselves show the old timeout; the implementation's IMP-A1-01 shows the base's "Hook timed out in 10000ms" at load 274–322 |
| API-002 | AC-A4 | two-server E2E | `peer-runtime-switch-two-server.e2e.test.ts`: (a) plain CLI; (b) a delayed CLI copy beside the original (the CALL_TOOL answer 600 ms after the call for the two PRS replies; `delay-edit.diff`); (c) the base's test file with the same delayed CLI | ENV-1 | Pass | `API-002-a4/*` | (a) `2 passed`, PRS-01 2779 ms; (b) `2 passed`, PRS-01 3320 ms (the delay applied); (c) base PRS-01 `the Antigravity agent answered: expected false to be true` at `:359`, PRS-02 passes | (b) first from `/tmp`: both failed at `delegate_task` (the copy's location; `a4-delayed*.txt`) |
| API-003 | AC-A2, AC-A3 | two-server E2E | the whole `remote-delegation-two-server.e2e.test.ts`, `REMOTE_E2E_EVIDENCE_DIR` set | ENV-1 | Pass | `API-003-rc/rc-file-summary.txt`, `remote-two-server-receipt.json`, `rc-load-samples.txt` | `Tests 62 passed (62)` in 743.6 s; RC-50 `"ownLog": 59, "ownLogTies": 46, "mateRowTies": 36`, pages 50 + 9; RC-12 `teamLiveAtStart` and `teamLiveAtBusy` both live; RC-31, RC-35, RC-37 recorded | the 1-minute load fell from 82 to 18 during the run (other work ended): a moderate-load confirmation; the implementation's four runs (165–485) cover heavy load, with RC-57, RC-33 and RC-60 classified as FU-A1, FU-A3 and FU-A4 |
| API-004 | AC-A5 | diff | `git diff --stat b835c56f5c..5b0a723b0d -- ':!tickets'` | — | Pass | (this row) | 3 files: the two two-server test files and `languageDetector.spec.ts` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-A1 | Yes | API-001, IMP-A1-01/02 | Proven | the hook's own 120 s timeout; passes under load and quiet |
| AC-A2 | Yes | API-003 (46 and 36 ties), the code | Proven | the oracle is the test's own statement of the rule |
| AC-A3 | Yes | API-003, IMP-A3 runs | Proven | 62/62 here; the remaining heavy-load failures are classified with follow-ups |
| AC-A4 | Yes | API-002 | Proven | 677's reproduction is red on the base and green on the branch |
| AC-A5 | Yes | API-004 | Proven | |

## Confidence

- Result: **Pass**. Confidence: **95%**.
- What lowers confidence:
  - my runs were at moderate load. Heavy load rests on the implementation's runs, where three cases still fail and are
    followed up (FU-A1, FU-A3, FU-A4);
  - my A-1 runs did not hit the old 10 s limit.
