# Code Review Report — agy-live-model-706

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-001; REQ-001, REQ-002, REQ-003; AC-001, AC-002, AC-003)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (the classification source log)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (Change Scope; sequence step 2 "Classify every suite naming an AGY model … move live paths to the helper"; the helper's shape)
- Supplemental Task Artifacts Reviewed As Context: None
- Relevant Solution Revision IDs: SR-001…
- Design Review Report Reviewed As Context: N/A — direct route (Medium / Low)
- Architecture Review Revision Record Reviewed As Context: N/A
- Relevant Architecture Review Revision IDs: N/A
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (the classification table; line 80 "Historical data: … unit tests")
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001)
- Relevant Implementation Revision IDs: IR-001 (`8323e56037`)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E Fail, API-REV-001 (85.3%), F-01
- Prior Review Round Reviewed: N/A (direct route, no source review)
- Latest Authoritative Round: 1
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`, "Failure F-01"
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery Revision Record Reviewed: N/A
- Failing Scenario IDs: REQ-002 / AC-002, REQ-001 / AC-001 (API-04)
- Exact Failing Commands / Execution Mode: `env -i … AGY_LIVE=1 pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts` fails with `Error: AGY_MODEL_UNAVAILABLE: gemini-3.8-flash-low` in 1.2 s
- Failure Evidence Paths: `evidence/API-04-unit-live-retired.log`; `evidence/SD-agy-models-20261203.txt` (no gemini-3.8 model is offered)

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception` (direct route)
- Classification evidence or correction required: none. The fix is test code in more files of the same kind.

## Review Scope

- Reviewed (Read by me):
  - the four files under `autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/` gated by `it.skipIf(process.env.AGY_LIVE !== "1")`:
    - `agy-production-live.test.ts:27,77`
    - `agy-restore-live.test.ts:45`
    - `agy-mcp-team-live.test.ts:46`
    - `agy-image-input-live.test.ts:67` (`process.env["AGY_LIVE_MODEL"] ?? "gemini-3.8-flash-low"`)
  - the base versions (same hard-coded model);
  - the other `gemini-3.8-flash` hits in that folder (`agy-call-throughput`, `agy-compaction-checkpoint`, `agy-stream-event-converter`). These pass the model only as a string to the converter, run no `agy`, and are correctly not live;
  - the helper `tests/e2e/helpers/agy-live-model.ts` (`AGY_LIVE_MODEL`, `requireOfferedAgyModel`, `pickOfferedAgyModel`, `expectAgyLaunch`);
  - the handoff's classification (line 80) and the design's sequence step 2.
- Reproduced by API/E2E: API-04. I ran nothing; the run and the code settle the origin.
- Explicit exclusions: API-01…03 (passed); the live repeat samples (next round, per the API/E2E plan).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood:
  - REQ-002: "Every suite path that runs the real `agy` uses the constant; no suite hard-codes an AGY model name …; the final list, each suite classified live / scripted / both, is in the implementation handoff."
  - REQ-001: `AGY_E2E_MODEL` is the only override; other AGY model environment names are removed from the touched suites.
- Behavior-basis status: `Confirmed`. The four tests run the real `agy` (opt-in `AGY_LIVE=1`, the live check documented in `docs/modules/antigravity_cli_runtime.md:192`). REQ-002 covers them, and the design's step 2 ("classify every suite naming an AGY model") reaches them. There is no requirement or design gap.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | REQ-002, AC-002; REQ-001, AC-001 | Operational | Developer or release check | Run the documented live AGY backend checks | `AGY_LIVE=1 vitest run …antigravity/*-live.test.ts` | Normal | Test → real `agy` launch with the hard-coded model | Runs on the shared live model; an unoffered model fails at the preflight with its reason | `antigravity_cli_runtime.md:192`; API-04 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | Four `AGY_LIVE=1` unit-folder tests still hard-code the retired `gemini-3.8-flash-low`, and one reads a second override name, `AGY_LIVE_MODEL`. The handoff filed them as "historical data: … unit tests". | SC-1; REQ-001, REQ-002 | `AGY_LIVE=1` run | Each fails at launch with `AGY_MODEL_UNAVAILABLE` (not a preflight naming the model, `agy models` and `AGY_E2E_MODEL`), so the documented live backend checks cannot run. | Files and lines above; API-04 | Promote | This ticket: it blocks AC-001/AC-002 | CR-001, `Local Fix` |
| CAND-02 | Could this be a design or requirement gap (unit-folder tests outside the scope)? | — | — | REQ-002 says "every suite path that runs the real `agy`", and the design's step 2 says classify every suite naming an AGY model. Neither limits it to `tests/e2e`. | requirements-doc.md:62; design-spec.md:82 | Reject | — | The scope covers them; this is a classification miss in implementation. |

## Classification

- Failure origin: **`Local Fix`**, owned by the **implementation engineer**.
  - It is an implementation defect of this test-only ticket: the approved scope covers these files, and IR-001's classification put them under "historical data".
  - It is not an API/E2E test or execution problem, and not a design or requirement gap.
  - It was not detectable in an earlier review, because the direct route had none.
- Required correction (CR-001):
  - Move the four live tests to the shared helper:
    - each takes its model from `AGY_LIVE_MODEL`;
    - each calls `requireOfferedAgyModel()` before its run. Without a server, the helper reads the product's `agy models`; confirm the reader path works in a unit-folder test;
    - each checks the launch with `expectAgyLaunch` where the test can read the run's launch.
  - Remove the `AGY_LIVE_MODEL` environment read in `agy-image-input-live.test.ts`. The constant of the same name is the helper's export, not an environment variable; `AGY_E2E_MODEL` is the only override.
  - Update the handoff's classification:
    - list the four as live (gated by `AGY_LIVE=1`);
    - keep the converter-only unit tests (`agy-call-throughput`, `agy-compaction-checkpoint`, `agy-stream-event-converter`) as not live, each named, since they pass the model only as a string;
    - rerun the AC-002 `git grep` with each remaining hit classified.
  - Check: one `AGY_LIVE=1` run of a moved test, green on the shared model, plus one red run with `AGY_E2E_MODEL=gemini-3.8-flash-high` that fails at the preflight with its reason, or a reason why the unit-folder form can't run the preflight. Record each in evidence.
- Unaffected: API-01…03 and the implementation's live greens. The API/E2E live repeat samples are planned for the next round.

## Recommended Recipient

- Implementation engineer (`Local Fix`, CR-001). Then API/E2E reruns its plan, including the live samples. The changed test code then gets the post-API/E2E test review.

## Follow-ups

- Follow-ups this review added: None.

## Residual Risks

- None beyond the planned API/E2E repeat runs.

## Latest Authoritative Result

- Review Decision: `Fail` (failure-origin classified)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: N/A (failure-origin round)
- Failure Origin: `Local Fix` (implementation). Four `AGY_LIVE=1` live tests under `tests/unit/…/antigravity/` were classified as historical data and not moved to the shared live model; one also reads a second override name.
- Recommended Recipient: implementation engineer
- Notes: the helper, the 701 gate integration and the Team suites' launch checks passed review by API/E2E. The fix only widens the move to these four files.
