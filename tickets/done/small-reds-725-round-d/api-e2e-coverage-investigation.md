# API/E2E Coverage Investigation — small-reds-725, Round D (D6)

- Requirement: REQ-D6. Implementation: `implementation-handoff.md`, commit `202564c05c` on origin/personal `130b3056fa`. Small / Low, direct; one test file, no product source. API/E2E revision `API-REV-001`, round 1.

## Review

- The product's `RootTeamRun.subscribeToEvents(observer: RunEventObserver<TeamRunEvent>)` (`root-team-run.ts:393`; `RunEventObserver<TEvent> = (event: TEvent) => void`, `run-view-stream.ts:26`) hands the observer each event itself, so the fake's listener now matches it. The source reads `eventSourceType` and `execution` (`application-agent-stream-runtime-source.ts:39-49`), so no `origin` is needed.
- **Envelope search, repeated:** `changeSequence: <n>` in the server tests and the web. The other hits are not Team `subscribeToEvents` fakes:
  - checkpoints (`agent-team-run-manager.integration.test.ts:184`, `team-run-history.test.ts:97`);
  - the stream handler's sequenced view (`agent-team-stream-handler.test.ts:206,218`);
  - the projector's sequenced input (`team-execution-view-projector.test.ts:81-113`).
  None of these files calls `subscribeToEvents`. In the fixed file, `changeSequence` appears only in the new comment.

## Planned Cases

| Case | Kind | Steps |
| --- | --- | --- |
| API-01 | Rerun | `tests/unit/application-agent-streaming` |
| API-R1 | Reused | IMP-D-02 (red on the base with the fix stashed) |
| API-02 | Review | above |
