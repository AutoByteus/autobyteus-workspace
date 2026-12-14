# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and the delta of each completed round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md` IR-001, round 1 (direct Small / Low route) | SR-001 (requirements), SR-002 (design), ARCH-REV-001 (Pass 9.95/10), IR-001, CRR-001 (Pass 10/10, parallel, DEC-004) | N/A | Pass / 95.3% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the single core-owned definition of the hidden trace types

- Triggering role, report path, and round: `/implementation_engineer`; `implementation-handoff.md` (IR-001), round 1; commit validated `c12461563f508230248f0cca15276ad174121d6d` (product tree identical to `bfbb10975f` and to the code-review commit `759e537556`).
- Triggering finding or case IDs: autobyteus-98 Round 5 (each core-owned hidden trace type has exactly one production definition in core; the server names it through core; nothing stored or shown changes); acceptance criteria AC-001..AC-004.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, ARCH-REV-001 (AR-001 Low), IR-001, CRR-001 (no findings). No delivery revision.
- Why this baseline or coverage/execution revision was recorded: first validation result of this ticket. The implementer asked for my own investigation and group pick before I read their plan, and for AC-001..AC-004 in my own fresh clone of the final commit.
- Coverage decisions or durable test paths changed: none. The durable checks are the existing literal-oracle tests; no test was added, updated or removed. Group pick: `ts-memory`, `ts-agent` (six files), `ts-llm` (two files), `work-journal`, `memory`, `run-history`, `others` (all), the fresh-start proof and the deploy-layout probe; `build-release` not picked (no build step or gate changed). The union with the implementer's plan (which left `others`, the two Anthropic files, three in-process e2e files and a deploy-layout probe to me) is in the investigation.
- Cases added, changed, removed, or rechecked: API-01..API-13, API-15, API-16 as planned (API-14, the reused fallback, was not needed), plus API-17 added during execution (the unchanged durable tests under five mutations). New relative to the implementer's IMP set: my own inventory (API-06), my own journal differential with four mutation controls (API-07), the stored-record differential (API-09), the deploy-layout probe (API-05), the `others` group by layer key (API-13), the durable tests under mutation (API-17). No result of the implementer was reused.
- Commands, environment, fixture, or broader-validation delta: fresh `git clone --no-local` of the commit into `/tmp/api98r5/gate/clone` (about 11 GB), unprivileged uid 65534, private loopback-only network namespace, `env -i`, disposable HOME with offline caches. Broader validation `Not Required` (the change moves where four string values and one type are defined; output byte-identical).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Independent Group Pick, Union, Planned Cases incl. API-17, revision ID), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (FU-002), `evidence/API-*.log` and `evidence/API-scripts/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 95.3%
- New or remaining failure IDs: none in scope. Out of scope: `pnpm test:native-input-history` fails at load at the base too (pre-existing; FU-002, already sent as autobyteus-823 FU-001 → Task autobyteus-827). Two sandbox-only failures, each with a passing control and not charged to the ticket: `agent-semantic-memory.test.ts` (capabilities, API-11/11b) and `web-generated-graphql-current.test.ts` (offline pnpm, API-13a/13b).
- Recommended owner: `/delivery_engineer` (direct route)
- Remaining risks, blocked evidence, or untested scope: `Not Tested`: `pnpm release:test` (design: not applicable), the gated live-provider / scripted-AGY / restore-transport / live-runtime work-journal e2e and `codex-live-memory-persistence`, the runtime-switch and context-files e2e, `web-probe` `native-video-node.mjs`, web feature tests, desktop packaging. `Next Round`: none. Residual risks: nothing in the repository enforces "each value written once" (the wider typed vocabulary is the Solution Designer's FU-001), one platform, an offline install, no live provider run.
