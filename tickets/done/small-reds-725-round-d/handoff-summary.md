# Handoff Summary — small-reds-725-round-d (autobyteus-725, Round D: D6)

## Summary Meta

- Ticket: `small-reds-725-round-d` (Project Task `autobyteus-725`, Round D, item D6). Round A, B and the test-only tree of Round C are merged (`tickets/done/small-reds-725/`, `tickets/done/small-reds-725-round-b/`, `tickets/in-progress/small-reds-725-round-c/`). **Round C's phase C-2 (C1's product change) is a separate package and is not touched here.**
- Date: `2026-12-04`
- Classification: `task_size: Small`, `architectural_risk: Low`, direct route. Architecture review, source review and test-code review: `Not Applicable`.
- Route: direct (implementation IR-D-01 → API/E2E API-REV-001 `Pass` 94.7% → delivery DR-001).
- Current Status: `Verified from evidence / finalized on personal; no release`. Merge `a87690dee5` (`b4f7acd316..a87690dee5`, `--no-ff`, 2026-12-04). Record copy: `autobyteus-delivery-records/small-reds-725-round-d-20261204/`. Details in `release-deployment-report.md`.
- Branch: `codex/small-reds-725-round-d`. Bootstrap base `origin/personal` @ `130b3056fa`. Commits `202564c05c` (fix) and `7d03bc629e` (API/E2E). The base then moved to `b4f7acd316` (autobyteus-22); delivery merged it in as `eb1a7d6e6b`.

## Delivery Summary

- **One test file, no product source** (`git diff origin/personal HEAD` outside `tickets/` is that file alone): `autobyteus-server-ts/tests/unit/application-agent-streaming/application-agent-runtime-source.test.ts`. The Team run fake's listener now receives the event itself instead of `{ changeSequence, event }`, which is what `RootTeamRun.subscribeToEvents(observer: RunEventObserver<TeamRunEvent>)` delivers since autobyteus-688 `809acffadb` (`root-team-run.ts:393`, `run-view-stream.ts:26`). The case "attributes nested current team-agent events through the closed producer envelope and filters selected members" failed at L57 (`expected [] to have a length of 1 but got +0`); it passes.
- **No `origin` added to the `TURN_STARTED` fixtures:** the code under test reads only `eventSourceType` and `execution` (`application-agent-stream-runtime-source.ts:39-49`), and the mapper's expected output is `{ type: "TURN_STARTED" }`.
- **Same-cause fakes: none.** The implementation searched every test that mentions `subscribeToEvents` (70 files in the server and web tests on the merged tree); API/E2E repeated the `changeSequence` search; delivery repeated both on the merged tree: the only file with both `subscribeToEvents` and `changeSequence` is this one (its comment names the old envelope), and the two other Team fakes that sit beside an application stream (`application-agent-communication-ws.integration.test.ts`, `team-run-service.test.ts`) already take the event itself.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: the one criterion is directly proven.
- Key evidence (under `evidence/`):
  - AC-D6, red on the base: `IMP-D-02-base-red.log` (base with the fix stashed: `1 failed | 1 passed`, `expected [] to have a length of 1 but got +0`). Delivery reproduced it on the latest base: the base's own copy of the test, run on the merged tree, fails the same way (`delivery/dr001-base-copy-red.log`, temporary copy removed).
  - AC-D6, green: `IMP-D-01` and `api/API-01-folder.log` (`3 passed (3)`, `25 passed (25)`), and delivery's run on the merged tree (`delivery/dr001-application-agent-streaming-folder.log`, same counts, load 33).
  - Typechecks on the merged tree (`delivery/dr001-typecheck-*.log`): server `production errors: 0; test-file errors: 925 in 291 files (baseline 925 in 291)`, web `85 in 35 (baseline 85 in 35)`. The implementation had not run the server typecheck (it widens a listener type only); delivery did, and it is at baseline.
- Final confidence 94.7% (API-REV-001), no category below 90%; the shortfall to 95% is that the proof is a unit run, which is all one unit fake needs. Delivery accepts it.
- Accepted unverified risks (`DEC-*`): none.

## Residual Risks For The User

- **Other reds on `personal` are not in this ticket.** The folder is green and the envelope search found nothing else, but nobody ran the whole server unit suite on the merged base for this round (not asked; TESTING.md places whole suites elsewhere). The Linux PTM's whole-suite run found D6; a red that run or a later one shows elsewhere is its own item (D5 was one, in Round C).
- **The test file keeps its one baselined type error** (TS2740, a partial `RootTeamRun` fake). It is not this ticket's and the baseline did not move.
- Nothing is released, and nothing of the user's was touched.

## Follow-ups

`follow-ups.md`: FU-001 (a fifth `TESTING.md` proposal about fakes of a changed callback shape; waits for the founder's one question with the four from Round C) and FU-002 (design case 37: D5 and D6 are two instances; the Solution Designer's). Neither is urgent; the Solution Designer sends them.

## Release

- No release. Not asked for; RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the change is one test file.
