# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this record holds the baseline and the delta of each completed validation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md` (product commit `4cd43dd36b`), autobyteus-98 Round 4, first validation | SR-001, SR-002, ARCH-REV-001, IR-001, CRR-001 | N/A | `Pass` · 95% (95.3% simple average; no category below 92%) |

## Revision Entries

### API-REV-001 — Baseline validation of the raw-trace ID move: fresh-clone built-path proof, differential of stored bytes, and real built-server flows

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md` and the Code Reviewer's CRR-001 Pass (`code-review-report.md`), Round 4 of autobyteus-98, candidate HEAD `4a37360bcd`.
- Triggering finding or case IDs: none (a first validation). The handoff asked for the plan before running, reuse of IMP-06/09/13/15/17/18/21/22 where they hold, the fresh-clone built-path proof (design A2) and the server e2e that drive the real writer.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001 (requirements), SR-002 (design, Small / Low), ARCH-REV-001 (Pass), IR-001 (implementation baseline), CRR-001 (Pass 10/10). No delivery revision.
- Why this baseline or coverage/execution revision was recorded: the first independent validation of the Round 4 candidate; it fills the Small / Low direct route's API/E2E gate before Delivery.
- Coverage decisions or durable test paths changed: none. The two writer cases the implementer added stay as they are (`Still Valid`); no durable test was added, updated or removed by API/E2E, and the temporary probes are kept as evidence only.
- Cases added, changed, removed, or rechecked: API-01..API-17 and the Not Tested items NT-1..NT-5 (all in the report). Reused from the implementation handoff: IMP-22 (API-14), IMP-21 (API-15), IMP-19 (API-16). Added while building the probes: API-06b and API-09b (controls that show a probe can fail). Rerun from the start after my own setup errors (progress log): API-01, API-04, API-06, API-07, API-12.
- Commands, environment, fixture, or broader-validation delta: a fresh `git clone --no-local` of the committed branch under an unprivileged user in a loopback-only network namespace with an allowlisted environment and offline caches; the release builder's order (frozen-lockfile install alone, contract builds, Prisma generate, `pnpm -C autobyteus-server-ts build`); server typecheck on the clean tree and after the frontend SDK build; built-writer probe in the workspace and the `pnpm deploy --prod` layouts (with a resolve-hook sentinel and a base-style control); a base-vs-candidate differential through the real accumulator including a folder the base wrote; the built-server turn-failure suite (27 cases) and its derived stored-id audit (239 records); the native refusal on the built server. Broader validation: `Required` and executed.

#### Prior Failure Resolution

None. This is the first round for this ticket; the known FU-001 recurrence (a clean-tree server typecheck gap) is out of scope and recorded in `follow-ups.md`.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (FU-001), `evidence/API-*`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, 95% overall; every critical acceptance criterion (AC-001..AC-004) proven directly; no category below 92%.
- New or remaining failure IDs: none in scope. FU-001 (out of scope, urgent, told to the Solution Designer).
- Recommended owner: Delivery Engineer (direct Small / Low route; test-code review `Not Required — direct low-risk route`).
- Remaining risks, blocked evidence, or untested scope: the Docker runtime image, desktop packaging and `build:mobile-web` were not run (no Docker engine; no build-input path changed); live Codex, Claude and native provider suites were not run (they need the user's signed-in CLIs, quota or vault keys; the id does not depend on a provider); no repository test fails if a second copy of the id template is added (by design, the single-owner fact is proved by source search and the built-file check); the strict `pnpm check:module-cycles` on the integrated commit is Delivery's gate (`Next Round`).
