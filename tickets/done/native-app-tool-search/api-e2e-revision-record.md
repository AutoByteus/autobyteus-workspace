# API/E2E Revision Record

One entry per completed API/E2E validation result. The coverage investigation and the execution coverage report stay authoritative; this file records the baseline or the delta and why.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `implementation_engineer`, `implementation-handoff.md`, round 1 (direct route) | SR-001, IR-001 | N/A | `Pass` / 95% overall (post-repository 90%) |

## Revision Entries

### API-REV-001 — Baseline validation of native app tool search: live models, a new application-host E2E, the whole server suites

- Triggering role, report path, and round: `implementation_engineer` (`implementation_engineer_6d09b65fb6544105adf1da8c9616a730`), `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/implementation-handoff.md`; round 1; direct route (`task_size` Medium, `architectural_risk` Low). Report: `/home/autobyteus/workspace/autobyteus-54/tickets/in-progress/native-app-tool-search/api-e2e-execution-coverage-report.md`.
- Triggering finding or case IDs: AC-005 (critical; needs a real model), the whole server unit, integration and E2E suites and the gated `get-project-task-worker-scope.e2e.test.ts`, all left to API/E2E by the handoff.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-001` (requirements and design), `IR-001` (implementation); no architecture review, code review or delivery revision on this route.
- Why this baseline or coverage/execution revision was recorded: first API/E2E round on the package.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/applications/native-application-tool-search.e2e.test.ts` (gated; `API-10`); nothing updated or removed (the stale-test scan `API-03` found nothing).
- Cases added, changed, removed, or rechecked: rechecked `API-01`, `API-02`, `API-03`, `API-05`, `API-06`, `API-07`, `API-08`, `API-09`, `API-13`, `API-14`, `API-16`; reused `API-04` (`IMP-03`/`IMP-04`/`IMP-06`/`IMP-07`), `API-15` (`IMP-15`) and the library and web typechecks; new `API-10`, `API-10-NEG` (five mutations), `API-11` (qwen) and `API-12` (gemma) live runs, `API-05-BASE` (base comparison of five failing files), `API-16` (web guards, added during the round).
- Commands, environment, fixture, or broader-validation delta: a node built from this worktree; Lead Radar release `lead-radar-1.0.0.tar.gz` through the Lead Radar worktree's live script (read only) with a logging proxy kept in `probes/lm-proxy-full.mjs`; every run under `env -i` with an allowlist; no owner keys. Broader validation `Required` and executed (`Live API`).

#### Prior Failure Resolution

None (first round, no prior failure).

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (planned cases, added during execution), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md` (rows), this record, `follow-ups.md` (`FU-005`–`FU-011`), `evidence/API-*`, `probes/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, 95% overall (post-repository 90%); AC-005 proven on both models. Three cases are recorded `Fail` for failures that are not this change's: `API-05` (5 unit files), `API-08` (3 E2E files); each fails for an environmental cause proved by a probe and is an urgent follow-up (`FU-005`–`FU-011`).
- New or remaining failure IDs: none in this change's reach; out of scope: `FU-005`, `FU-006`, `FU-007`, `FU-008` (server unit), `FU-009`, `FU-010`, `FU-011` (server E2E); library: `FU-002`–`FU-004` (already recorded by the implementation).
- Recommended owner: delivery engineer (route: direct low-risk Pass); the follow-ups go through the Solution Designer.
- Remaining risks, blocked evidence, or untested scope: a Nebius model run (no key); live Codex, Claude Agent SDK and Antigravity application runs (unchanged code and suites cover them); a full Lead Radar search (no search provider here, outside the ticket); a restore of a stopped native run that holds an application tool; the system-prompt guidance question (`FU-001`).

Keep prior entries. Add a new entry for later rework instead of rewriting history, except to correct a factual error.
