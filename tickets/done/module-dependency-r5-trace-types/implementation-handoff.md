# Implementation Handoff · autobyteus-98 Round 5 · module-dependency-r5-trace-types

2026-12-14 UTC · IR-001 · Implementation Engineer.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small / Low matches the direct rule (→ `/api_e2e_engineer`). The standing user rule DEC-004 also requires an **independent code review before merge**, so the handoff goes to `/code_reviewer` as well. My self-review below does not replace it. Architecture review ran before implementation: `ARCH-REV-001` Pass, 9.95/10 (AR-001 Low, handled in passing).
- Requirements doc: `tickets/in-progress/module-dependency-r5-trace-types/requirements-doc.md` (SR-001, Approved)
- Investigation notes: `tickets/in-progress/module-dependency-r5-trace-types/investigation-notes.md` (E1–E11)
- Solution revision record: `tickets/in-progress/module-dependency-r5-trace-types/solution-revision-record.md`
- Design spec (required on every route): `tickets/in-progress/module-dependency-r5-trace-types/design-spec.md` (SR-002)
- Supplemental task artifacts: `solution-handoff.md` (routing note), `follow-ups.md` (FU-001, wider vocabulary; not part of this round)
- Design review report: `tickets/in-progress/module-dependency-r5-trace-types/design-review-report.md` (ARCH-REV-001, Pass)
- Architecture review revision record: `tickets/in-progress/module-dependency-r5-trace-types/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial round)
- Coverage investigation (written before the change and any check): `tickets/in-progress/module-dependency-r5-trace-types/implementation-coverage-investigation.md`

## Current Implementation Summary

Each core-owned hidden trace type now has exactly one production definition, in core, and the server names it through core. A new leaf module `autobyteus-ts/src/memory/llm-request-recovery-trace.ts` owns `LLM_REQUEST_RECOVERY_TRACE_TYPE = 'llm_request_recovery'` (it had no owner constant before; the recovery boundary and the server's journal each spelled the string). The recovery boundary uses it. The server's Work Journal `case` labels for `system_instruction`, `llm_request_recovery` and `output_limit_recovery`, and the run-scope record type `MemoryRunTraceEvent`, use core's constants. No stored value, journal byte or snapshot changed.

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/module-dependency-r5-trace-types/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: AR-001 (Low, in passing; classified in the AC-001 evidence, no code change)

**Workspace:** worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r5-trace-types`, branch `codex/module-dependency-r5-trace-types`, base `origin/personal` `a3492e07f0`. Commits: product `bfbb10975f` (the four files), coverage investigation `6800743f91`, evidence and revision record `05a9f60550`, and the last commit of this round (this handoff and the IMP-13/14/16 logs). Not pushed, not merged.

**The whole product diff (4 files: +14/−6 in the three modified files, 5 lines in the new one):**
- New `autobyteus-ts/src/memory/llm-request-recovery-trace.ts`: no imports, unannotated `const`, doc comment.
- `autobyteus-ts/src/memory/llm-request-recovery.ts`: one import; `traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE` at the one writer (line 98).
- `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts`: three imports from core subpaths; the three `case` labels use them (group, order and omit reason unchanged).
- `autobyteus-server-ts/src/agent-memory/domain/models.ts`: `import type` of the two system-instruction constants; `traceType: typeof SYSTEM_INSTRUCTION_TRACE_TYPE; sourceEvent: typeof SYSTEM_INSTRUCTIONS_SUPPLIED_SOURCE_EVENT;`.
- Unchanged by design: every test literal and the loop snapshot, replay kinds, run-event types, the web, the frozen migration copy, server-owned trace types, `tool_continuation`, `AgentTurnInterruptedEvent`.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk (Mandatory)"; `design-review-report.md` "Routing Classification Review"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: four files, no behavior, data or contract change (the journal bytes are identical before and after, IMP-09b; the snapshot is untouched, IMP-05b); the dependency direction S → C already existed for both server files; 94/231/265 reciprocal pairs, 0 new (IMP-06). The one structural addition, a new core module the server's built path must resolve, is proved by the fresh start (IMP-12). Nothing found during implementation raises the risk.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` per `get_handoff_rules` (Small / Low), plus `Code Review` because the user's standing rule DEC-004 requires an independent code review before merge.
- Lightweight implementation self-review completed for the direct route: `Yes`. I re-read the final diff against REQ-001–004 and the design's four-file scope, and checked it with an oracle (IMP-15) rather than by eye.
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: one definition each, in core; every production use names it | `autobyteus-ts/src/memory/llm-request-recovery-trace.ts` (new owner); journal `case` labels and `models.ts` types import core's constants | Inventory 40 hits → 37; every quoted spelling left is the core owner or a classified other contract (IMP-01, IMP-07, IMP-15). Module graph: 94/231/265, 0 new (IMP-06) |
| UC-002 | Refactored: a rolled-back LLM request stores the same record | LLM phase failure → `LlmRequestRecoveryBoundary.restore` → `host.appendRawTrace({ traceType: LLM_REQUEST_RECOVERY_TRACE_TYPE, … })` (`llm-request-recovery.ts:98`) | Core recovery tests (literal oracle `llm_request_recovery`) and the 41-test loop event-sequence, snapshot untouched (IMP-04c, IMP-05, IMP-05b) |
| UC-003 | Refactored: the journal omits the three hidden types exactly as before | `WorkJournalFileRenderer.render` → `nonToolRecordLine` → `switch (record.traceType)` with core's constants → `{ kind: "omitted", reason: RUNTIME_MACHINERY }` | Journal of a fixed memory with all three types (turn and run scope): byte-identical, sha256 `35d337ed…` before and after (IMP-03, IMP-09b). Journal tests pass (IMP-08). Built server omits all three (IMP-12d) |
| UC-004 | Passing through: `MemoryRunTraceEvent` accepts the same values | `agent-memory/domain/models.ts` `typeof` core's constants, type-only import; `raw-trace-record-normalizer.ts` builds the record unchanged | Server typecheck production 0 (IMP-12b); agent-memory and run-history tests pass (IMP-10); mutation M5 shows the type derivation is checked (IMP-11) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-ts/src/memory/llm-request-recovery-trace.ts` (new), `autobyteus-ts/src/memory/llm-request-recovery.ts`
- `autobyteus-server-ts/src/agent-work-journal/rendering/non-tool-record-lines.ts`, `autobyteus-server-ts/src/agent-memory/domain/models.ts`
- Proof tooling kept as evidence, not product: `evidence/IMP-scripts/` (journal probe, mutation runner, built-path probe, scope oracle, inventory, helpers) and the two rendered journals `evidence/IMP-03-journal-before.md`, `evidence/IMP-09-journal-after.md`.

## Important Assumptions

- Core's `exports` `./*` and `./*/*` → `./dist/*` cover the new subpath (design E4/E11). Proved on a clean clone: built `dist` has the module after `prepare:source`, and the built server resolves it (IMP-12b, IMP-12d).
- The journal's switch discriminant stays `string` for turn records; a wrong label is a silent fall-through to the shown default, so the proof of the labels is behavior (journal tests, byte comparison, mutations), not the typecheck.

## Known Risks

- None found. Residual, by design: the journal still spells types the server owns (`user`, `assistant`, `reasoning`, `system_task_notification`, `provider_compaction_boundary`, `tool_continuation`) as literals (follow-up FU-001 of this ticket). The interruption source event `AgentTurnInterruptedEvent` is the next round.
- AR-001 (architecture reviewer, Low): the five `SYSTEM_INSTRUCTIONS_SUPPLIED` hits that E6 does not list are classified in `implementation-coverage-investigation.md` §3 and by the oracle: `agent-presentation-event.ts:109`, `agent-presentation-message-projector.ts:43`, `collaboration-agent-presentation-adapter.ts:298`, `team-agent-event.ts:92`, `services/agent-streaming/models.ts:11` are run, stream and presentation event types (wire vocabularies shared with the web), separate from the stored `source_event`. Left unchanged.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: move every production spelling of a core-owned fact to its owner (same cause and remedy as Rounds 3 and 4).
- Reviewed root-cause classification: a consumer re-spells a value owned by core memory, so the two can drift silently behind a `string`-typed switch.
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `No Refactor Needed` beyond the stated four-file change
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: leaf module pattern followed (like `output-limit-recovery-trace.ts`); the server imports constants without importing the recovery machinery. DESIGN.md rule 12: the new file is built by each gate's own prepare (`prepare:source` → `prepare:shared`, one owner, unchanged); the fresh-start proof is IMP-12. The build-only release run (`pnpm release:test`) was **not run**: the design records it as not applicable (no build step or gate changes) and the architecture reviewer said no release run is needed.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (nothing dead in the touched code; the five literal copies are removed)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes` (largest delta is +4 lines)
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision": none; "Data Contract": stored record unchanged
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: the constants hold the stored strings; journal bytes and the loop snapshot are unchanged (IMP-09b, IMP-05b)
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux aarch64, Node v22.23.5, pnpm 10.28.2. Every check ran in a **private network namespace with loopback only**, an empty scratch `HOME` and `TMPDIR`, under `env -i` (`iso`, `evidence/IMP-scripts/iso-lib.sh`). No user node, no real data, nothing on port 8001, no provider key. The staged Prisma engine files are copied from the machine's cache and hash-checked (8 of 8), because an empty `HOME` otherwise makes Prisma ask `binaries.prisma.sh`.
- The worktree had dependencies installed with `--ignore-scripts`; I ran `prepare:source` (IMP-02) and the core build (IMP-04a) myself. The fresh clone ran the full `pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store` (the namespace has no network, so `--offline` and the store path are the only additions to the runner's `pnpm install --frozen-lockfile`).
- The worktree keeps untracked build output from `prepare:source` (`autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/`); it is not committed. The scratch clone and its 11 GB were removed; the scratch folder `/tmp/98r5-imp-zKEmTVFz` keeps only logs and scripts.
- The core's own `tsc -p tsconfig.json --noEmit` (src and tests) reports 202 errors, all in `tests/` and `../test-support/`, none in `src/`, and the same 202 at the base (IMP-12f, IMP-12g). Core has no test-file typecheck gate; its compile gate is `pnpm -C autobyteus-ts build` (IMP-04a).

## Checks Run

Evidence files follow the team's `evidence-files.md`. Every row ran in the environment above. "Fresh clone" rows are a `git clone --no-local` of the worktree at the stated commit with the frozen install only.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `git grep` inventory of the four values over C and S `src`, frozen migrations excluded (`inventory.sh`) | `6800743f91` (before the change) | worktree | all of C and S `src` | AC-001 (before) | Pass | `evidence/IMP-01-inventory-before.log` | `hits: 40`; `non-tool-record-lines.ts:70,72,73`; `llm-request-recovery.ts:97`; `models.ts:41,42` |
| IMP-02 | `iso pnpm -C autobyteus-server-ts prepare:source` (setup: core, contracts, backend SDK, Prisma) | `6800743f91` | worktree | the prepare chain | setup | Pass | `evidence/IMP-02-prepare-source.log` | `# exit 0` |
| IMP-03 | Journal probe: `WorkJournalFileRenderer` on a fixed memory (turn and run-scope `system_instruction`, `llm_request_recovery`, `output_limit_recovery`, plus reasoning, compaction, `tool_continuation`, `operation_boundary`, an unnamed type, user, agent), two runtimes | `6800743f91` | worktree | the unchanged journal, real renderer | AC-003 (before) | Pass | `evidence/IMP-03-journal-before.log`, `evidence/IMP-03-journal-before.md` | `rendered 4 · omitted 7 · source 11`; `1270 bytes sha256 35d337edd72467035f0898abbd33ef3a1d53bebe6ab03d4cbfea1b6e14c087ea` |
| IMP-04a | `iso pnpm -C autobyteus-ts build` | `bfbb10975f` | worktree | core compile, the new module and its import | AC-001 core build | Pass | `evidence/IMP-04a-core-build.log` | `[verify:runtime-deps] OK`; `# exit 0` |
| IMP-04b | `iso pnpm -C autobyteus-ts exec tsc -p tsconfig.json --noEmit` (src and tests), classified | `bfbb10975f` | worktree | core src and tests under the loose test config | AC-001 | Pass (pre-existing test-file errors only, same count at base: IMP-12f/12g) | `evidence/IMP-04b-core-typecheck.log` | 202 `error TS` lines, none under `src/`: `tests/unit` 114, `tests/integration` 81, `../test-support` 5, `tests/setup.ts` 2 |
| IMP-04c | `iso pnpm -C autobyteus-ts exec vitest run tests/unit/memory --no-watch` (includes `llm-request-recovery.test.ts`) | `bfbb10975f` | worktree | core memory incl. the recovery boundary, literal oracle | AC-002, REQ-002 | Pass | `evidence/IMP-04c-core-memory-tests.log` | `Test Files  46 passed (46)`; `Tests  386 passed (386)` |
| IMP-05 | `iso pnpm -C autobyteus-ts exec vitest run tests/integration/agent/agent-loop-event-sequence.test.ts --no-watch` | `bfbb10975f` | worktree | the whole agent loop incl. recovery; snapshot with 4 × `llm_request_recovery` | AC-002, REQ-002 | Pass | `evidence/IMP-05-core-event-sequence.log` | `Tests  41 passed (41)` |
| IMP-05b | `snap.sh`: the snapshot file is not modified by the run | `bfbb10975f` | worktree | the snapshot file | AC-002 | Pass | `evidence/IMP-05b-snapshot-untouched.log` | `snapshot lines naming llm_request_recovery: 4`; `snapshot unchanged: yes` |
| IMP-06 | `iso pnpm check:module-cycles --ticket` | `bfbb10975f` | worktree | the import graph (committed trees, base vs candidate) | AC-001, REQ-001 | Pass | `evidence/IMP-06-module-cycles.log` | `total pairs: depth 1 94; depth 2 231; depth 3 265`; `new reciprocal folder pairs: 0`; `result: no new reciprocal folder pair (exit 0)`; `review: no finding` |
| IMP-07 | the same inventory as IMP-01, after the change | `bfbb10975f` | worktree | all of C and S `src` | AC-001 (after) | Pass | `evidence/IMP-07-inventory-after.log` | `hits: 37`; no hit at `non-tool-record-lines.ts` for the three literals; one new `llm-request-recovery-trace.ts:5` |
| IMP-08 | `iso pnpm -C autobyteus-server-ts exec vitest run tests/agent-work-journal --no-watch` | `bfbb10975f` | worktree | journal renderer (literal oracles for all three types), services, restore | AC-003, REQ-003 | Pass | `evidence/IMP-08-server-journal-tests.log` | `Test Files  19 passed \| 1 skipped (20)`; `Tests  260 passed \| 2 skipped (262)`; the skipped file is the gated perf test `work-journal-open-file-cost.perf.test.ts` |
| IMP-09 (a, b) | Journal probe after the change (`probe-run.sh`), then `cmp.sh` against IMP-03 | `bfbb10975f` | worktree | the changed journal, real renderer | AC-003, REQ-003 | Pass | `evidence/IMP-09a-journal-after.log`, `evidence/IMP-09-journal-after.md`, `evidence/IMP-09b-journal-compare.log` | `journal bytes: identical`; before and after both `1270 bytes sha256 35d337ed…` |
| IMP-10 | `iso pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-memory tests/integration/agent-memory tests/unit/run-history --no-watch` | `bfbb10975f` | worktree | normalizer, read model, history replay from raw traces | AC-004, REQ-004 | Pass | `evidence/IMP-10-server-memory-history-tests.log` | `Test Files  91 passed (91)`; `Tests  623 passed \| 2 skipped (625)` (the skips are single pre-existing `skip` cases in two files) |
| IMP-11 | `mutate.py`: five mutations, each applied, run and reverted: M1 core value mistyped, M2 recovery `case` label mistyped, M3 output-limit label removed, M4 system-instruction label removed, M5 `sourceEvent` typed from the wrong constant | `bfbb10975f` | worktree | proves the tests and typecheck catch the relevant mistakes | REQ-001, REQ-003, REQ-004 | Pass | `evidence/IMP-11-mutations.log` | `-> KILLED` five times for the named reason (M1: core recovery test and journal test; M2–M4: journal renderer test; M5: `raw-trace-record-normalizer.ts(118,7): error TS2322`); `tracked files changed after all mutations: none`; `mutation result: PASS (all killed for the right reasons)` |
| IMP-12a | Fresh clone: `iso pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store` | `bfbb10975f` | fresh clone | install only | AC-001 fresh start (rule 12) | Pass | `evidence/IMP-12a-fresh-install.log` | `Done in 9.4s`; `# exit 0` |
| IMP-12b | Fresh clone: `iso sh gate.sh` = `pnpm -C autobyteus-server-ts typecheck` | `bfbb10975f` | fresh clone | `pretypecheck` builds core with the new module; the gate reads it from built `dist` | AC-001, AC-004 | Pass | `evidence/IMP-12b-fresh-server-typecheck.log` | `core dist has the new module before the gate: no`; `core dist has the new module after prepare: yes`; `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-12c | Fresh clone: `iso pnpm -C autobyteus-server-ts build` | `bfbb10975f` | fresh clone | the server build (`tsc -p tsconfig.build.json`, assets, identity, built bootstrap smoke) | AC-001 fresh start | Pass | `evidence/IMP-12c-fresh-server-build.log` | `Built-in agents bootstrap smoke check passed.`; `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.`; `# exit 0` |
| IMP-12d | Fresh clone: `built-probe.mjs` run from `autobyteus-server-ts` against `dist` and core's built `dist` | `bfbb10975f` | fresh clone | the built journal module and the new core subpath at runtime | AC-001, AC-003 | Pass | `evidence/IMP-12d-fresh-built-probe.log` | five `PASS:` lines, e.g. `PASS: built journal omits llm_request_recovery -- {"kind":"omitted","reason":"runtime machinery (D5)"}` and `PASS: subpath resolves into core's built dist` |
| IMP-12e | Fresh clone: `iso pnpm -C autobyteus-web typecheck` | `bfbb10975f` | fresh clone | the web gate, whose cross-package project compiles server source | AC-001 fresh start, TESTING.md "Both typechecks" | Pass | `evidence/IMP-12e-fresh-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-12f, IMP-12g | Fresh clone: `tsc -p tsconfig.json --noEmit` in `autobyteus-ts`, error count at the product commit and at the base | `bfbb10975f`; `a3492e07f0` | fresh clone | core src and tests | AC-001 (no error added) | Pass | `evidence/IMP-12f-core-tsc-product.log`, `evidence/IMP-12g-core-tsc-base.log` | `202` at both |
| IMP-13 | `iso python3 scripts/check_licensing.py` (worktree root) | `05a9f60550` | worktree | repository licensing | release-metadata gates (TESTING.md "Fresh-start build") | Pass | `evidence/IMP-13-licensing.log` | `Licensing is consistent.`; `# exit 0` |
| IMP-14 | `iso python3 scripts/check_repository_artifact_hygiene.py` (worktree root) | `05a9f60550` | worktree | repository artifact hygiene | same | Pass | `evidence/IMP-14-hygiene.log` | `Repository artifact hygiene check passed.`; `# exit 0` |
| IMP-15 | Scope oracle `bash scope.sh bfbb10975f` | `bfbb10975f` | worktree | the diff, the owner of each value, the new module's shape, the untouched oracles | AC-001, REQ-001, Scope Guardrail | Pass | `evidence/IMP-15-scope.log` | 13 `PASS:` lines; `PASS: the product diff outside tickets/ is exactly the four files of the design (one new, three modified)`; `PASS: llm_request_recovery: only its new core owner`; `scope result: PASS` |
| IMP-16 | `bash scripts/check_secrets.sh a3492e07f06088b07ef7995d60f57806c3dcda52..HEAD` after committing the evidence | `05a9f60550` | worktree | every commit of the ticket | RELEASE.md Secret Gate | Pass | `evidence/IMP-16-secrets.log` | `secret gate: scanning 6 commit(s)`; `secret gate: PASS (no secrets found)` |

- Base merged this round: `No`. The worktree was made from the fetched `origin/personal` `a3492e07f0` (user rule: always on the latest).

- Not run, and why (left to API/E2E, gated, needs a live system):
  - The build-only release run (`pnpm release:test`): not required (design: not applicable; the architecture reviewer: no release run needed).
  - The whole server `test:unit`, integration and e2e suites, and the `others` architecture tests: the change keeps every stored value, so I ran the focused folders above (journal, agent-memory, run-history, core memory and the loop sequence). The e2e tests that spell `system_instruction` read stored values that did not change; left to API/E2E's own pick.
  - The gated perf test `work-journal-open-file-cost.perf.test.ts` (skipped by its gate).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server and core source only; no rendered frontend or interaction changed.

## Downstream Coverage Hints / Suggested Scenarios

- Repeat AC-003 independently: render a Work Journal for a memory that holds all three hidden types (turn and run scope) on the base commit `a3492e07f0` and on HEAD, and compare the bytes. `evidence/IMP-scripts/journal-probe.test.ts` shows one way (it needs `PROBE_OUT`).
- Repeat the fresh start in your own clone: frozen install only; `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web typecheck`. Core's `dist` must not contain `memory/llm-request-recovery-trace.js` before `prepare:source`.
- A real native-runtime recovery (a rolled-back LLM request) in the server e2e/integration layers would exercise the stored record end to end; the unit and loop-sequence layers are covered above.
- Optional: a stored `raw_traces_*.jsonl` that holds a `llm_request_recovery` record must render in the journal as omitted (IMP-12d shows this on the built module).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes, owned by `api_e2e_engineer`: independent coverage investigation and group pick (`others` always), execution of AC-001–AC-004 against the final commit, and the confidence score. Independent code review (`/code_reviewer`) is required by DEC-004 before merge, with the delivery steps of DEC-005 after (no release).
