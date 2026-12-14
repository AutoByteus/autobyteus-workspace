# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and the delta of each completed round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md` IR-001, round 1 (direct Small / Low route) | SR-001 (requirements), SR-003 (design), ARCH-REV-001 (Fail) and ARCH-REV-002 (Pass 10.0/10), IR-001, CRR-001 (Pass 10/10, parallel, DEC-004) | N/A | Pass / 95.5% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the single core-owned definition of the `AgentTurnInterruptedEvent` source event

- Triggering role, report path, and round: `/implementation_engineer`; `implementation-handoff.md` (IR-001), round 1; commit validated `7c57d3bb8ee08e1556fe3680af4b9bc18f10fb20` (product tree identical to the product commit `560aae86da` and to the implementer's `c261b2da56`).
- Triggering finding or case IDs: autobyteus-99 / Task 98 Round 6 (the stored `source_event` `AgentTurnInterruptedEvent` has one production definition in core memory; the runner, the manager's default, the boundary reader and the server rule use it; stored values and behavior unchanged; a test fails if a reader and the writer disagree); acceptance criteria AC-001..AC-004.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-003, ARCH-REV-001 (Fail), ARCH-REV-002 (Pass 10.0/10), IR-001, CRR-001 (no findings; FU-001 added by the reviewer). No delivery revision.
- Why this baseline or coverage/execution revision was recorded: first validation result of this ticket. The implementer asked for my own investigation and group pick before I read their plan, and for AC-001..AC-004 in my own fresh clone of the final commit, including a real native run with an open tool call stopped for a reason other than `user_interrupt`.
- Coverage decisions or durable test paths changed: none by me. The implementer's new `native-interrupted-tool-result-agreement.test.ts` is the one durable addition; I judged its validity and sensitivity (API-11b, API-12). Group pick: `ts-memory`, `ts-agent` and `ts-llm` (whole groups), `memory`, `run-history`, `work-journal`, `autobyteus-runtime` (unit and integration), two single files of `skills` and `migrations`, `others` (all), the fresh-start proof and the deploy-layout probe; `build-release` and the other run-status groups not picked (reasons in the investigation). The union with the implementer's plan (which left out `ts-llm`, `migrations` and `others`, and left the real native run and the deploy layout to me) is in the investigation.
- Cases added, changed, removed, or rechecked: API-01..API-15 as planned, with API-09d added and API-11 widened by two in-process e2e files (see the report's Round). New relative to the implementer's IMP set: my own inventory (API-06), the real native run interrupted three ways, compared with the base (API-07), the server's replay and journal over those stored runs, 2 × 2 (API-08), the deploy-layout probe (API-05), the whole core groups (API-09), the server groups by layer key (API-11), the six mutations on the durable tests (API-12), the `others` group by layer key (API-13). No result of the implementer was reused.
- Commands, environment, fixture, or broader-validation delta: fresh `git clone --no-local` of the commit into `/tmp/api98r6/gate/clone`, unprivileged uid 65534, private loopback-only network namespace, `env -i`, disposable HOME with offline caches, no provider key, no user node or data. Broader validation `Not Required` (the change moves where one string value is defined; stored lines and next requests byte-identical to the base).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Independent Group Pick, Union, Planned Cases, revision ID), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (FU-002), `evidence/API-*.log` and `evidence/API-scripts/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 95.5%
- New or remaining failure IDs: none in scope. Out of scope: `pnpm test:native-input-history` fails at load at the base too (pre-existing; FU-002, already sent as autobyteus-823 FU-001 → Task autobyteus-827). Two sandbox-only failures, each with a passing control and not charged to the ticket: `agent-semantic-memory.test.ts` (capabilities, API-11b/11b2) and `web-generated-graphql-current.test.ts` (offline pnpm, API-13a/13a2). The code reviewer's FU-001 (journal vs replay for `runtime_stop`) is visible in API-08, unchanged.
- Recommended owner: `/delivery_engineer` (direct route)
- Remaining risks, blocked evidence, or untested scope: `Not Tested`: `pnpm release:test` (design: not applicable), the gated live-provider and live-runtime e2e, the gated work-journal perf test, `episodic-catalog.e2e`, the LM Studio integration file, `web-probe` `native-video-node.mjs`, web feature tests, desktop packaging, the other runtimes' interrupt flows. `Next Round`: none. Residual risks: nothing in the repository enforces "defined once" (the new test checks agreement through the manager's default and the server rule; runner and reader sites are held by the existing core tests), one platform, an offline install, no live provider run.
