# API/E2E Revision Record

|Revision|Trigger|Upstream|Prior|Result / confidence|
|---|---|---|---|---|
|API-REV-001|Implementation Engineer, implementation-handoff.md, round 1|IR-001, SR-001 and SR-002|N/A|Pass / 96.4%|

## API-REV-001 — Effective settings on closed rows

- Baseline for AC-001–008. Direct Small/Low, no review revision. Prior failures: none.
- API-01 reuses focused evidence. API-02–10 exercise server, others and browser paths, two-language packaged renderer and production phone, and schema projection. API-11 committed-tree gates. API-12 adds explicit Off/On composition on top of menu and row units.
- Updated five stale expectations and extended mobile reopen coverage in 30fefe22f8. Paths and case IDs: api-e2e-execution-coverage-report.md, Durable Coverage Changed In The Codebase. No removals. No product edits.
- Plan: api-e2e-coverage-investigation.md. Environment, acceptance proof, retries, scorecard, cleanup and evidence: api-e2e-execution-coverage-report.md and evidence/. DEC-007 serialized heavy runs on this Mac with load recorded; no waiver.
- No unresolved failures or blocked checks. Local scripted provider catalog/turns and browser phone, not external inference or physical devices. Next owner: Delivery Engineer.
